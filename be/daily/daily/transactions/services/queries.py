from __future__ import annotations

from decimal import Decimal

from django.db.models import QuerySet
from django.db.models import Sum

from daily.common.enums import BudgetGroup
from daily.common.enums import TransactionStatus
from daily.common.enums import TransactionType
from daily.common.money import ZERO
from daily.common.money import quantize_money
from daily.transactions.models import Transaction
from daily.users.models import User


def eligible_transactions_qs(user: User) -> QuerySet[Transaction]:
    """Transactions that count toward financial summaries."""
    return Transaction.objects.filter(
        user=user,
        is_excluded=False,
    ).exclude(
        transaction_status__in=[
            TransactionStatus.FAILED,
            TransactionStatus.EXCLUDED,
        ],
    )


def spend_queryset(user: User) -> QuerySet[Transaction]:
    return eligible_transactions_qs(user).filter(
        transaction_type=TransactionType.EXPENSE,
    ).exclude(
        transaction_status__in=[
            TransactionStatus.REVERSED,
            TransactionStatus.REFUNDED,
        ],
    ).exclude(budget_group=BudgetGroup.TRANSFER)


def income_queryset(user: User) -> QuerySet[Transaction]:
    return eligible_transactions_qs(user).filter(
        transaction_type=TransactionType.INCOME,
        budget_group=BudgetGroup.INCOME,
    ).exclude(
        transaction_status__in=[
            TransactionStatus.REVERSED,
            TransactionStatus.REFUNDED,
        ],
    )


def sum_amount(qs: QuerySet[Transaction]) -> Decimal:
    total = qs.aggregate(total=Sum("amount"))["total"]
    return quantize_money(total or ZERO)
