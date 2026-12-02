from django.conf import settings
from django.db import models
from django.utils.translation import gettext_lazy as _

from daily.common.enums import BudgetGroup
from daily.common.enums import BudgetStatus


class MonthlyBudget(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="monthly_budgets",
    )
    month = models.DateField(help_text=_("First day of the calendar month"))
    currency = models.CharField(max_length=3, default="INR")
    planned_monthly_budget = models.DecimalField(max_digits=14, decimal_places=2)
    planned_income = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    status = models.CharField(
        max_length=16,
        choices=BudgetStatus.choices,
        default=BudgetStatus.ACTIVE,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _("monthly budget")
        verbose_name_plural = _("monthly budgets")
        ordering = ["-month"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "month"],
                name="uniq_user_month_budget",
            ),
        ]
        indexes = [
            models.Index(fields=["user", "-month"]),
            models.Index(fields=["user", "status"]),
        ]

    def __str__(self) -> str:
        return f"{self.user_id}:{self.month.isoformat()}"


class BudgetAllocation(models.Model):
    monthly_budget = models.ForeignKey(
        MonthlyBudget,
        on_delete=models.CASCADE,
        related_name="allocations",
    )
    budget_group = models.CharField(max_length=16, choices=BudgetGroup.choices)
    category = models.ForeignKey(
        "categories.Category",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="budget_allocations",
    )
    planned_amount = models.DecimalField(max_digits=14, decimal_places=2)
    effective_from = models.DateField(null=True, blank=True)
    effective_to = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = _("budget allocation")
        verbose_name_plural = _("budget allocations")
        indexes = [
            models.Index(fields=["monthly_budget", "budget_group"]),
        ]

    def __str__(self) -> str:
        return f"{self.monthly_budget_id}:{self.budget_group}:{self.planned_amount}"
