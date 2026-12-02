from __future__ import annotations

from datetime import date
from datetime import datetime
from decimal import Decimal
from zoneinfo import ZoneInfo

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction as db_transaction
from django.http import HttpRequest
from django.utils import timezone

from daily.audit.services import record_audit_event
from daily.budgets.models import BudgetAllocation
from daily.budgets.models import MonthlyBudget
from daily.common.enums import BudgetGroup
from daily.common.enums import BudgetStatus
from daily.common.money import ZERO
from daily.common.money import ensure_positive_amount
from daily.common.money import quantize_money
from daily.users.models import User


def user_timezone(user: User) -> ZoneInfo:
    profile = getattr(user, "profile", None)
    tz_name = profile.timezone if profile and profile.timezone else "Asia/Kolkata"
    try:
        return ZoneInfo(tz_name)
    except Exception:  # noqa: BLE001
        return ZoneInfo("Asia/Kolkata")


def current_month_start(user: User, at: datetime | None = None) -> date:
    now = at or timezone.now()
    local = now.astimezone(user_timezone(user))
    return date(local.year, local.month, 1)


def get_current_budget(user: User) -> MonthlyBudget | None:
    month = current_month_start(user)
    return (
        MonthlyBudget.objects.filter(user=user, month=month)
        .prefetch_related("allocations")
        .first()
    )


def create_budget(
    *,
    user: User,
    month: date | None,
    planned_monthly_budget: Decimal | str,
    planned_income: Decimal | str = ZERO,
    currency: str | None = None,
    daily_allocation: Decimal | str | None = None,
    lifestyle_allocation: Decimal | str | None = None,
    fixed_allocation: Decimal | str | None = None,
    request: HttpRequest | None = None,
) -> MonthlyBudget:
    try:
        total = ensure_positive_amount(planned_monthly_budget)
    except ValueError as exc:
        raise DjangoValidationError({"planned_monthly_budget": [str(exc)]}) from exc

    income = quantize_money(planned_income or ZERO)
    if income < ZERO:
        raise DjangoValidationError({"planned_income": ["Must be >= 0."]})

    month_start = month or current_month_start(user)
    month_start = date(month_start.year, month_start.month, 1)

    if MonthlyBudget.objects.filter(user=user, month=month_start).exists():
        raise DjangoValidationError(
            {"month": ["A budget already exists for this month."]},
        )

    profile = getattr(user, "profile", None)
    currency_code = (currency or (profile.currency if profile else "INR")).upper()

    # Default split: 50% daily, 20% lifestyle, 30% fixed if not provided.
    daily = (
        quantize_money(daily_allocation)
        if daily_allocation is not None
        else quantize_money(total * Decimal("0.50"))
    )
    lifestyle = (
        quantize_money(lifestyle_allocation)
        if lifestyle_allocation is not None
        else quantize_money(total * Decimal("0.20"))
    )
    fixed = (
        quantize_money(fixed_allocation)
        if fixed_allocation is not None
        else quantize_money(total - daily - lifestyle)
    )
    allocation_sum = daily + lifestyle + fixed
    if allocation_sum != total:
        raise DjangoValidationError(
            {
                "allocations": [
                    f"Daily+Lifestyle+Fixed ({allocation_sum}) must equal "
                    f"planned_monthly_budget ({total}).",
                ],
            },
        )

    with db_transaction.atomic():
        budget = MonthlyBudget.objects.create(
            user=user,
            month=month_start,
            currency=currency_code,
            planned_monthly_budget=total,
            planned_income=income,
            status=BudgetStatus.ACTIVE,
        )
        for group, amount in (
            (BudgetGroup.DAILY, daily),
            (BudgetGroup.LIFESTYLE, lifestyle),
            (BudgetGroup.FIXED, fixed),
        ):
            BudgetAllocation.objects.create(
                monthly_budget=budget,
                budget_group=group,
                planned_amount=amount,
                effective_from=month_start,
            )
        record_audit_event(
            target_user=user,
            actor_user=user,
            action="budget.created",
            entity_type="monthly_budget",
            entity_id=budget.pk,
            request=request,
            metadata={"month": month_start.isoformat(), "planned": str(total)},
        )
    return budget


def update_budget(
    *,
    budget: MonthlyBudget,
    actor: User,
    request: HttpRequest | None = None,
    planned_monthly_budget: Decimal | str | None = None,
    planned_income: Decimal | str | None = None,
    status: str | None = None,
    daily_allocation: Decimal | str | None = None,
    lifestyle_allocation: Decimal | str | None = None,
    fixed_allocation: Decimal | str | None = None,
) -> MonthlyBudget:
    dirty: list[str] = []
    with db_transaction.atomic():
        if planned_monthly_budget is not None:
            try:
                budget.planned_monthly_budget = ensure_positive_amount(
                    planned_monthly_budget,
                )
            except ValueError as exc:
                raise DjangoValidationError(
                    {"planned_monthly_budget": [str(exc)]},
                ) from exc
            dirty.append("planned_monthly_budget")
        if planned_income is not None:
            budget.planned_income = quantize_money(planned_income)
            if budget.planned_income < ZERO:
                raise DjangoValidationError({"planned_income": ["Must be >= 0."]})
            dirty.append("planned_income")
        if status is not None:
            if status not in BudgetStatus.values:
                raise DjangoValidationError({"status": ["Invalid status."]})
            budget.status = status
            dirty.append("status")
        if dirty:
            budget.save(update_fields=[*dirty, "updated_at"])

        group_updates = {
            BudgetGroup.DAILY: daily_allocation,
            BudgetGroup.LIFESTYLE: lifestyle_allocation,
            BudgetGroup.FIXED: fixed_allocation,
        }
        if any(v is not None for v in group_updates.values()):
            for group, amount in group_updates.items():
                if amount is None:
                    continue
                alloc, _ = BudgetAllocation.objects.get_or_create(
                    monthly_budget=budget,
                    budget_group=group,
                    category=None,
                    defaults={
                        "planned_amount": quantize_money(amount),
                        "effective_from": budget.month,
                    },
                )
                if alloc.planned_amount != quantize_money(amount):
                    alloc.planned_amount = quantize_money(amount)
                    alloc.save(update_fields=["planned_amount"])

            # Validate allocation sum matches planned budget when all three exist.
            amounts = {
                a.budget_group: a.planned_amount
                for a in budget.allocations.filter(
                    budget_group__in=[
                        BudgetGroup.DAILY,
                        BudgetGroup.LIFESTYLE,
                        BudgetGroup.FIXED,
                    ],
                    category__isnull=True,
                )
            }
            if len(amounts) == 3:
                total_alloc = sum(amounts.values(), ZERO)
                if total_alloc != budget.planned_monthly_budget:
                    raise DjangoValidationError(
                        {
                            "allocations": [
                                f"Allocations ({total_alloc}) must equal "
                                f"planned_monthly_budget "
                                f"({budget.planned_monthly_budget}).",
                            ],
                        },
                    )

        record_audit_event(
            target_user=budget.user,
            actor_user=actor,
            action="budget.updated",
            entity_type="monthly_budget",
            entity_id=budget.pk,
            request=request,
            metadata={"fields": dirty},
        )
    return budget
