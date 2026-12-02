from django.conf import settings
from django.db import models
from django.utils.translation import gettext_lazy as _

from daily.common.enums import BudgetGroup
from daily.common.enums import PaymentMethod
from daily.common.enums import TransactionSource
from daily.common.enums import TransactionStatus
from daily.common.enums import TransactionType


class Transaction(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="transactions",
    )
    category = models.ForeignKey(
        "categories.Category",
        on_delete=models.PROTECT,
        related_name="transactions",
    )
    # Forward-compatible placeholders until accounts/trips apps exist.
    bank_account_id = models.BigIntegerField(null=True, blank=True)
    trip_id = models.BigIntegerField(null=True, blank=True)
    related_transaction = models.ForeignKey(
        "self",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="related_transactions",
    )
    external_reference = models.CharField(max_length=255, blank=True)
    deduplication_fingerprint = models.CharField(max_length=255, blank=True)
    idempotency_key = models.CharField(max_length=128, null=True, blank=True)
    merchant = models.CharField(max_length=255, blank=True)
    narration = models.TextField(blank=True)
    notes = models.TextField(blank=True)
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    currency = models.CharField(max_length=3, default="INR")
    transaction_type = models.CharField(
        max_length=16,
        choices=TransactionType.choices,
    )
    transaction_status = models.CharField(
        max_length=16,
        choices=TransactionStatus.choices,
        default=TransactionStatus.POSTED,
    )
    budget_group = models.CharField(max_length=16, choices=BudgetGroup.choices)
    payment_method = models.CharField(
        max_length=16,
        choices=PaymentMethod.choices,
        default=PaymentMethod.OTHER,
    )
    transaction_at = models.DateTimeField()
    posted_at = models.DateTimeField(null=True, blank=True)
    imported_at = models.DateTimeField(null=True, blank=True)
    source = models.CharField(
        max_length=32,
        choices=TransactionSource.choices,
        default=TransactionSource.MANUAL,
    )
    is_excluded = models.BooleanField(default=False)
    user_category_override = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _("transaction")
        verbose_name_plural = _("transactions")
        ordering = ["-transaction_at", "-id"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "idempotency_key"],
                condition=models.Q(idempotency_key__isnull=False),
                name="uniq_user_idempotency_key",
            ),
            models.CheckConstraint(
                condition=models.Q(amount__gt=0),
                name="transaction_amount_positive",
            ),
        ]
        indexes = [
            models.Index(fields=["user", "-transaction_at"]),
            models.Index(fields=["user", "budget_group", "is_excluded"]),
            models.Index(fields=["user", "transaction_status"]),
            models.Index(fields=["deduplication_fingerprint"]),
        ]

    def __str__(self) -> str:
        return f"{self.user_id}:{self.amount}:{self.budget_group}"


class TransactionCorrection(models.Model):
    transaction = models.ForeignKey(
        Transaction,
        on_delete=models.CASCADE,
        related_name="corrections",
    )
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="transaction_corrections",
    )
    previous_category = models.ForeignKey(
        "categories.Category",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
    )
    new_category = models.ForeignKey(
        "categories.Category",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
    )
    previous_budget_group = models.CharField(max_length=16, blank=True)
    new_budget_group = models.CharField(max_length=16, blank=True)
    reason = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = _("transaction correction")
        verbose_name_plural = _("transaction corrections")

    def __str__(self) -> str:
        return f"correction:{self.transaction_id}"
