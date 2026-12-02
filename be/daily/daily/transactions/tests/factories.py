from __future__ import annotations

from decimal import Decimal

from django.utils import timezone
from factory import Faker
from factory import LazyFunction
from factory import SubFactory
from factory.django import DjangoModelFactory

from daily.categories.models import Category
from daily.common.enums import BudgetGroup
from daily.common.enums import PaymentMethod
from daily.common.enums import TransactionSource
from daily.common.enums import TransactionStatus
from daily.common.enums import TransactionType
from daily.transactions.models import Transaction
from daily.users.tests.factories import UserFactory


def system_category(icon_key: str = "food") -> Category:
    return Category.objects.get(is_system=True, icon_key=icon_key)


class TransactionFactory(DjangoModelFactory[Transaction]):
    user = SubFactory(UserFactory)
    amount = Decimal("100.00")
    currency = "INR"
    transaction_type = TransactionType.EXPENSE
    transaction_status = TransactionStatus.POSTED
    budget_group = BudgetGroup.DAILY
    payment_method = PaymentMethod.UPI
    merchant = Faker("company")
    source = TransactionSource.MANUAL
    transaction_at = LazyFunction(timezone.now)
    posted_at = LazyFunction(timezone.now)

    class Meta:
        model = Transaction

    @classmethod
    def _create(cls, model_class, *args, **kwargs):
        if "category" not in kwargs:
            kwargs["category"] = system_category("food")
            kwargs.setdefault("budget_group", kwargs["category"].spending_group)
        return super()._create(model_class, *args, **kwargs)
