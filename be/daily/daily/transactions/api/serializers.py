from rest_framework import serializers

from daily.common.enums import BudgetGroup
from daily.common.enums import PaymentMethod
from daily.common.enums import TransactionStatus
from daily.common.enums import TransactionType
from daily.common.money import money_to_str
from daily.transactions.models import Transaction


class MoneyField(serializers.DecimalField):
    def to_representation(self, value):
        return money_to_str(value)


class TransactionSerializer(serializers.ModelSerializer[Transaction]):
    amount = MoneyField(max_digits=14, decimal_places=2)
    category_name = serializers.CharField(source="category.name", read_only=True)

    class Meta:
        model = Transaction
        fields = [
            "id",
            "category",
            "category_name",
            "amount",
            "currency",
            "transaction_type",
            "transaction_status",
            "budget_group",
            "payment_method",
            "merchant",
            "narration",
            "notes",
            "transaction_at",
            "posted_at",
            "source",
            "is_excluded",
            "user_category_override",
            "related_transaction",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "category_name",
            "posted_at",
            "source",
            "is_excluded",
            "user_category_override",
            "created_at",
            "updated_at",
        ]


class TransactionCreateSerializer(serializers.Serializer):
    amount = serializers.DecimalField(max_digits=14, decimal_places=2)
    category_id = serializers.IntegerField()
    transaction_at = serializers.DateTimeField()
    payment_method = serializers.ChoiceField(choices=PaymentMethod.choices)
    merchant = serializers.CharField(required=False, allow_blank=True, default="")
    narration = serializers.CharField(required=False, allow_blank=True, default="")
    notes = serializers.CharField(required=False, allow_blank=True, default="")
    transaction_type = serializers.ChoiceField(
        choices=TransactionType.choices,
        required=False,
    )
    budget_group = serializers.ChoiceField(
        choices=BudgetGroup.choices,
        required=False,
    )
    currency = serializers.CharField(required=False, max_length=3, allow_blank=True)
    related_transaction_id = serializers.IntegerField(required=False, allow_null=True)
    transaction_status = serializers.ChoiceField(
        choices=TransactionStatus.choices,
        required=False,
        default=TransactionStatus.POSTED,
    )


class TransactionUpdateSerializer(serializers.Serializer):
    amount = serializers.DecimalField(max_digits=14, decimal_places=2, required=False)
    merchant = serializers.CharField(required=False, allow_blank=True)
    narration = serializers.CharField(required=False, allow_blank=True)
    notes = serializers.CharField(required=False, allow_blank=True)
    payment_method = serializers.ChoiceField(
        choices=PaymentMethod.choices,
        required=False,
    )
    transaction_at = serializers.DateTimeField(required=False)
    transaction_status = serializers.ChoiceField(
        choices=TransactionStatus.choices,
        required=False,
    )
    related_transaction_id = serializers.IntegerField(required=False, allow_null=True)


class CategoriseSerializer(serializers.Serializer):
    category_id = serializers.IntegerField()
    budget_group = serializers.ChoiceField(
        choices=BudgetGroup.choices,
        required=False,
    )
    reason = serializers.CharField(required=False, allow_blank=True, default="")
