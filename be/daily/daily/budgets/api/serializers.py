from rest_framework import serializers

from daily.budgets.models import BudgetAllocation
from daily.budgets.models import MonthlyBudget
from daily.common.money import money_to_str


class MoneyField(serializers.DecimalField):
    def to_representation(self, value):
        return money_to_str(value)


class BudgetAllocationSerializer(serializers.ModelSerializer[BudgetAllocation]):
    planned_amount = MoneyField(max_digits=14, decimal_places=2)

    class Meta:
        model = BudgetAllocation
        fields = [
            "id",
            "budget_group",
            "category",
            "planned_amount",
            "effective_from",
            "effective_to",
        ]
        read_only_fields = fields


class MonthlyBudgetSerializer(serializers.ModelSerializer[MonthlyBudget]):
    planned_monthly_budget = MoneyField(max_digits=14, decimal_places=2)
    planned_income = MoneyField(max_digits=14, decimal_places=2)
    allocations = BudgetAllocationSerializer(many=True, read_only=True)

    class Meta:
        model = MonthlyBudget
        fields = [
            "id",
            "month",
            "currency",
            "planned_monthly_budget",
            "planned_income",
            "status",
            "allocations",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "status",
            "allocations",
            "created_at",
            "updated_at",
        ]


class BudgetCreateSerializer(serializers.Serializer):
    month = serializers.DateField(required=False)
    planned_monthly_budget = serializers.DecimalField(max_digits=14, decimal_places=2)
    planned_income = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        required=False,
        default="0.00",
    )
    currency = serializers.CharField(required=False, max_length=3, allow_blank=True)
    daily_allocation = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        required=False,
    )
    lifestyle_allocation = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        required=False,
    )
    fixed_allocation = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        required=False,
    )


class BudgetUpdateSerializer(serializers.Serializer):
    planned_monthly_budget = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        required=False,
    )
    planned_income = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        required=False,
    )
    status = serializers.CharField(required=False)
    daily_allocation = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        required=False,
    )
    lifestyle_allocation = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        required=False,
    )
    fixed_allocation = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        required=False,
    )
