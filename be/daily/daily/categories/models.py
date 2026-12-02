from django.conf import settings
from django.db import models
from django.utils.translation import gettext_lazy as _

from daily.common.enums import BudgetGroup


class Category(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="categories",
    )
    name = models.CharField(max_length=100)
    icon_key = models.CharField(max_length=64)
    spending_group = models.CharField(max_length=16, choices=BudgetGroup.choices)
    colour = models.CharField(max_length=16, blank=True)
    is_system = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _("category")
        verbose_name_plural = _("categories")
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["icon_key"],
                condition=models.Q(is_system=True),
                name="uniq_system_category_icon_key",
            ),
        ]
        indexes = [
            models.Index(fields=["is_system", "is_active"]),
            models.Index(fields=["user", "is_active"]),
        ]

    def __str__(self) -> str:
        return self.name
