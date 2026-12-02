from django.contrib import admin

from daily.budgets.models import BudgetAllocation
from daily.budgets.models import MonthlyBudget


class BudgetAllocationInline(admin.TabularInline):
    model = BudgetAllocation
    extra = 0


@admin.register(MonthlyBudget)
class MonthlyBudgetAdmin(admin.ModelAdmin):
    list_display = [
        "user",
        "month",
        "planned_monthly_budget",
        "planned_income",
        "status",
        "currency",
    ]
    list_filter = ["status", "currency"]
    search_fields = ["user__email"]
    raw_id_fields = ["user"]
    inlines = [BudgetAllocationInline]


@admin.register(BudgetAllocation)
class BudgetAllocationAdmin(admin.ModelAdmin):
    list_display = ["monthly_budget", "budget_group", "planned_amount", "category"]
    list_filter = ["budget_group"]
    raw_id_fields = ["monthly_budget", "category"]
