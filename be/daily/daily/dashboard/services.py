from __future__ import annotations

from calendar import monthrange
from datetime import date
from datetime import datetime
from datetime import time
from decimal import Decimal

from django.utils import timezone

from daily.budgets.services import current_month_start
from daily.budgets.services import get_current_budget
from daily.budgets.services import user_timezone
from daily.common.enums import BudgetGroup
from daily.common.money import ZERO
from daily.common.money import money_to_str
from daily.common.money import quantize_money
from daily.transactions.services.queries import income_queryset
from daily.transactions.services.queries import spend_queryset
from daily.transactions.services.queries import sum_amount
from daily.users.models import User


def _day_bounds(user: User, day: date) -> tuple[datetime, datetime]:
    tz = user_timezone(user)
    start = datetime.combine(day, time.min, tzinfo=tz)
    end = datetime.combine(day, time.max, tzinfo=tz)
    return start, end


def _month_bounds(user: User, month_start: date) -> tuple[datetime, datetime]:
    tz = user_timezone(user)
    last_day = monthrange(month_start.year, month_start.month)[1]
    start = datetime.combine(month_start, time.min, tzinfo=tz)
    end = datetime.combine(
        date(month_start.year, month_start.month, last_day),
        time.max,
        tzinfo=tz,
    )
    return start, end


def _group_spend(user: User, start: datetime, end: datetime) -> dict[str, Decimal]:
    qs = spend_queryset(user).filter(transaction_at__gte=start, transaction_at__lte=end)
    return {
        BudgetGroup.DAILY: sum_amount(qs.filter(budget_group=BudgetGroup.DAILY)),
        BudgetGroup.LIFESTYLE: sum_amount(
            qs.filter(budget_group=BudgetGroup.LIFESTYLE),
        ),
        BudgetGroup.FIXED: sum_amount(qs.filter(budget_group=BudgetGroup.FIXED)),
    }


def dashboard_today(user: User, on: date | None = None) -> dict:
    """
    Today summary.

    Allowance carryover/boost/reserved are stubbed at 0.00 until Milestone 3.
    """
    tz = user_timezone(user)
    today = on or timezone.now().astimezone(tz).date()
    start, end = _day_bounds(user, today)
    month_start = date(today.year, today.month, 1)
    budget = get_current_budget(user)

    daily_spent = sum_amount(
        spend_queryset(user).filter(
            budget_group=BudgetGroup.DAILY,
            transaction_at__gte=start,
            transaction_at__lte=end,
        ),
    )
    # Base daily allowance from monthly daily allocation / days in month.
    days_in_month = monthrange(today.year, today.month)[1]
    base = ZERO
    currency = "INR"
    if budget:
        currency = budget.currency
        daily_alloc = next(
            (
                a.planned_amount
                for a in budget.allocations.all()
                if a.budget_group == BudgetGroup.DAILY and a.category_id is None
            ),
            ZERO,
        )
        if daily_alloc:
            base = quantize_money(daily_alloc / Decimal(days_in_month))

    available = quantize_money(base - daily_spent)
    return {
        "date": today.isoformat(),
        "currency": currency,
        "allowance": {
            "base": money_to_str(base),
            "carryover": "0.00",  # M3
            "boost": "0.00",  # M3
            "spent": money_to_str(daily_spent),
            "reserved": "0.00",  # M3
            "available": money_to_str(available),
        },
        "bank_sync": {
            "status": "not_connected",
            "last_synced_at": None,
        },
        "notes": {
            "allowance_engine": (
                "carryover/boost/reserved are stubbed until Milestone 3"
            ),
        },
    }


def dashboard_month(user: User, month: date | None = None) -> dict:
    month_start = month or current_month_start(user)
    month_start = date(month_start.year, month_start.month, 1)
    start, end = _month_bounds(user, month_start)
    budget = (
        get_current_budget(user)
        if month_start == current_month_start(user)
        else user.monthly_budgets.filter(month=month_start)
        .prefetch_related("allocations")
        .first()
    )

    groups = _group_spend(user, start, end)
    total_spent = groups[BudgetGroup.DAILY] + groups[BudgetGroup.LIFESTYLE] + groups[
        BudgetGroup.FIXED
    ]
    income_received = sum_amount(
        income_queryset(user).filter(
            transaction_at__gte=start,
            transaction_at__lte=end,
        ),
    )

    currency = budget.currency if budget else "INR"
    planned = budget.planned_monthly_budget if budget else ZERO
    planned_income = budget.planned_income if budget else ZERO

    alloc = {BudgetGroup.DAILY: ZERO, BudgetGroup.LIFESTYLE: ZERO, BudgetGroup.FIXED: ZERO}
    if budget:
        for a in budget.allocations.filter(category__isnull=True):
            if a.budget_group in alloc:
                alloc[a.budget_group] = a.planned_amount

    return {
        "month": month_start.isoformat()[:7],
        "currency": currency,
        "planned_monthly_budget": money_to_str(planned),
        "planned_income": money_to_str(planned_income),
        "total_spent": money_to_str(total_spent),
        "daily_spent": money_to_str(groups[BudgetGroup.DAILY]),
        "lifestyle_spent": money_to_str(groups[BudgetGroup.LIFESTYLE]),
        "fixed_spent": money_to_str(groups[BudgetGroup.FIXED]),
        "income_received": money_to_str(income_received),
        "allocations": {
            "daily": money_to_str(alloc[BudgetGroup.DAILY]),
            "lifestyle": money_to_str(alloc[BudgetGroup.LIFESTYLE]),
            "fixed": money_to_str(alloc[BudgetGroup.FIXED]),
        },
        "remaining_budget": money_to_str(quantize_money(planned - total_spent)),
        "transaction_count": spend_queryset(user)
        .filter(transaction_at__gte=start, transaction_at__lte=end)
        .count(),
        "notes": {
            "allowance_engine": (
                "carryover/boost/reserved deferred to Milestone 3"
            ),
        },
    }
