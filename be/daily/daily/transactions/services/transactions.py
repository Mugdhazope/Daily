from __future__ import annotations

import hashlib
import json
from datetime import datetime
from decimal import Decimal
from typing import Any

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError
from django.db import transaction as db_transaction
from django.http import HttpRequest
from django.utils import timezone

from daily.audit.services import record_audit_event
from daily.categories.models import Category
from daily.common.enums import BudgetGroup
from daily.common.enums import TransactionSource
from daily.common.enums import TransactionStatus
from daily.common.enums import TransactionType
from daily.common.money import ensure_positive_amount
from daily.common.money import quantize_money
from daily.transactions.models import Transaction
from daily.transactions.models import TransactionCorrection
from daily.users.models import User


class IdempotencyConflict(Exception):
    """Raised when the same idempotency key is reused with a different payload."""


def _default_type_for_group(group: str) -> str:
    if group == BudgetGroup.INCOME:
        return TransactionType.INCOME
    if group == BudgetGroup.TRANSFER:
        return TransactionType.TRANSFER
    return TransactionType.EXPENSE


def _fingerprint(payload: dict[str, Any]) -> str:
    raw = json.dumps(payload, sort_keys=True, default=str)
    return hashlib.sha256(raw.encode()).hexdigest()


def create_manual_transaction(
    *,
    user: User,
    amount: Decimal | str,
    transaction_at: datetime,
    payment_method: str,
    category_id: int,
    request: HttpRequest | None = None,
    merchant: str = "",
    narration: str = "",
    notes: str = "",
    transaction_type: str | None = None,
    budget_group: str | None = None,
    currency: str | None = None,
    related_transaction_id: int | None = None,
    transaction_status: str = TransactionStatus.POSTED,
    idempotency_key: str | None = None,
    idempotency_payload: dict[str, Any] | None = None,
) -> tuple[Transaction, bool]:
    """
    Create a manual transaction.

    Returns (transaction, created). On idempotent replay, created=False.
    """
    category = Category.objects.filter(is_active=True).filter(
        models_q_accessible(user),
        pk=category_id,
    ).first()
    if category is None:
        raise DjangoValidationError({"category_id": ["Category not found."]})

    try:
        money = ensure_positive_amount(amount)
    except ValueError as exc:
        raise DjangoValidationError({"amount": [str(exc)]}) from exc

    group = budget_group or category.spending_group
    if group not in BudgetGroup.values:
        raise DjangoValidationError({"budget_group": ["Invalid budget group."]})

    tx_type = transaction_type or _default_type_for_group(group)
    if tx_type not in TransactionType.values:
        raise DjangoValidationError({"transaction_type": ["Invalid transaction type."]})

    profile_currency = "INR"
    profile = getattr(user, "profile", None)
    if profile and profile.currency:
        profile_currency = profile.currency
    currency_code = (currency or profile_currency).upper()

    related = None
    if related_transaction_id is not None:
        related = Transaction.objects.filter(
            user=user,
            pk=related_transaction_id,
        ).first()
        if related is None:
            raise DjangoValidationError(
                {"related_transaction_id": ["Related transaction not found."]},
            )

    payload = idempotency_payload or {
        "amount": str(money),
        "category_id": category_id,
        "transaction_at": transaction_at.isoformat(),
        "payment_method": payment_method,
        "merchant": merchant,
        "budget_group": group,
        "transaction_type": tx_type,
    }
    fingerprint = _fingerprint(payload)

    if idempotency_key:
        existing = Transaction.objects.filter(
            user=user,
            idempotency_key=idempotency_key,
        ).first()
        if existing is not None:
            if existing.deduplication_fingerprint != fingerprint:
                raise IdempotencyConflict(
                    "Idempotency key was already used with a different payload.",
                )
            return existing, False

    now = timezone.now()
    try:
        with db_transaction.atomic():
            tx = Transaction.objects.create(
                user=user,
                category=category,
                amount=money,
                currency=currency_code,
                transaction_type=tx_type,
                transaction_status=transaction_status,
                budget_group=group,
                payment_method=payment_method,
                merchant=merchant,
                narration=narration,
                notes=notes,
                transaction_at=transaction_at,
                posted_at=now if transaction_status == TransactionStatus.POSTED else None,
                source=TransactionSource.MANUAL,
                related_transaction=related,
                idempotency_key=idempotency_key or None,
                deduplication_fingerprint=fingerprint,
            )
    except IntegrityError as exc:
        # Race on idempotency key
        if idempotency_key:
            existing = Transaction.objects.filter(
                user=user,
                idempotency_key=idempotency_key,
            ).first()
            if existing is not None:
                if existing.deduplication_fingerprint != fingerprint:
                    raise IdempotencyConflict(
                        "Idempotency key was already used with a different payload.",
                    ) from exc
                return existing, False
        raise

    record_audit_event(
        target_user=user,
        actor_user=user,
        action="transaction.created",
        entity_type="transaction",
        entity_id=tx.pk,
        request=request,
        metadata={"amount": str(money), "budget_group": group, "source": "MANUAL"},
    )
    return tx, True


def models_q_accessible(user: User):
    from django.db.models import Q

    return Q(is_system=True) | Q(user=user)


def update_transaction(
    *,
    tx: Transaction,
    actor: User,
    request: HttpRequest | None = None,
    **fields: Any,
) -> Transaction:
    allowed = {
        "merchant",
        "narration",
        "notes",
        "payment_method",
        "transaction_at",
        "transaction_status",
        "related_transaction_id",
    }
    dirty: list[str] = []
    for key, value in fields.items():
        if key not in allowed or value is None:
            continue
        if key == "related_transaction_id":
            if value:
                related = Transaction.objects.filter(user=actor, pk=value).first()
                if related is None:
                    raise DjangoValidationError(
                        {"related_transaction_id": ["Related transaction not found."]},
                    )
                tx.related_transaction = related
            else:
                tx.related_transaction = None
            dirty.append("related_transaction")
            continue
        setattr(tx, key, value)
        dirty.append(key)

    if "amount" in fields and fields["amount"] is not None:
        try:
            tx.amount = ensure_positive_amount(fields["amount"])
        except ValueError as exc:
            raise DjangoValidationError({"amount": [str(exc)]}) from exc
        dirty.append("amount")

    if dirty:
        tx.save(update_fields=[*dirty, "updated_at"])
        record_audit_event(
            target_user=tx.user,
            actor_user=actor,
            action="transaction.updated",
            entity_type="transaction",
            entity_id=tx.pk,
            request=request,
            metadata={"fields": dirty},
        )
    return tx


def categorise_transaction(
    *,
    tx: Transaction,
    actor: User,
    category_id: int,
    budget_group: str | None = None,
    reason: str = "",
    request: HttpRequest | None = None,
) -> Transaction:
    category = Category.objects.filter(is_active=True).filter(
        models_q_accessible(actor),
        pk=category_id,
    ).first()
    if category is None:
        raise DjangoValidationError({"category_id": ["Category not found."]})

    new_group = budget_group or category.spending_group
    if new_group not in BudgetGroup.values:
        raise DjangoValidationError({"budget_group": ["Invalid budget group."]})

    previous_category = tx.category
    previous_group = tx.budget_group

    with db_transaction.atomic():
        tx.category = category
        tx.budget_group = new_group
        tx.user_category_override = True
        # Keep type aligned with income/transfer groups when categorising.
        if new_group == BudgetGroup.INCOME:
            tx.transaction_type = TransactionType.INCOME
        elif new_group == BudgetGroup.TRANSFER:
            tx.transaction_type = TransactionType.TRANSFER
        elif tx.transaction_type == TransactionType.INCOME:
            tx.transaction_type = TransactionType.EXPENSE
        tx.save(
            update_fields=[
                "category",
                "budget_group",
                "user_category_override",
                "transaction_type",
                "updated_at",
            ],
        )
        TransactionCorrection.objects.create(
            transaction=tx,
            actor=actor,
            previous_category=previous_category,
            new_category=category,
            previous_budget_group=previous_group,
            new_budget_group=new_group,
            reason=reason,
        )
        record_audit_event(
            target_user=tx.user,
            actor_user=actor,
            action="transaction.categorised",
            entity_type="transaction",
            entity_id=tx.pk,
            request=request,
            metadata={
                "previous_budget_group": previous_group,
                "new_budget_group": new_group,
                "category_id": category.pk,
            },
        )
    return tx


def exclude_transaction(
    *,
    tx: Transaction,
    actor: User,
    request: HttpRequest | None = None,
) -> Transaction:
    tx.is_excluded = True
    tx.transaction_status = TransactionStatus.EXCLUDED
    tx.save(update_fields=["is_excluded", "transaction_status", "updated_at"])
    record_audit_event(
        target_user=tx.user,
        actor_user=actor,
        action="transaction.excluded",
        entity_type="transaction",
        entity_id=tx.pk,
        request=request,
    )
    return tx


def mark_refunded(
    *,
    original: Transaction,
    actor: User,
    amount: Decimal | str | None = None,
    request: HttpRequest | None = None,
) -> Transaction:
    """
    Create a linked refund adjustment and mark the original as REFUNDED.

    The refund row uses SYSTEM_ADJUSTMENT / EXPENSE with negated attribution
    handled by status REFUNDED on original + exclusion from spend queryset.
    """
    refund_amount = quantize_money(amount) if amount is not None else original.amount
    try:
        refund_amount = ensure_positive_amount(refund_amount)
    except ValueError as exc:
        raise DjangoValidationError({"amount": [str(exc)]}) from exc

    with db_transaction.atomic():
        original.transaction_status = TransactionStatus.REFUNDED
        original.save(update_fields=["transaction_status", "updated_at"])
        refund, _ = create_manual_transaction(
            user=original.user,
            amount=refund_amount,
            transaction_at=timezone.now(),
            payment_method=original.payment_method,
            category_id=original.category_id,
            request=request,
            merchant=original.merchant,
            narration=f"Refund for transaction {original.pk}",
            transaction_type=original.transaction_type,
            budget_group=original.budget_group,
            currency=original.currency,
            related_transaction_id=original.pk,
            transaction_status=TransactionStatus.REFUNDED,
        )
        # Override source after create (create_manual forces MANUAL).
        refund.source = TransactionSource.SYSTEM_ADJUSTMENT
        refund.save(update_fields=["source", "updated_at"])
        record_audit_event(
            target_user=original.user,
            actor_user=actor,
            action="transaction.refunded",
            entity_type="transaction",
            entity_id=original.pk,
            request=request,
            metadata={"refund_transaction_id": refund.pk, "amount": str(refund_amount)},
        )
    return refund
