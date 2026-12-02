from django.db import models
from django.utils.translation import gettext_lazy as _


class BudgetGroup(models.TextChoices):
    DAILY = "DAILY", _("Daily")
    LIFESTYLE = "LIFESTYLE", _("Lifestyle")
    FIXED = "FIXED", _("Fixed")
    INCOME = "INCOME", _("Income")
    TRANSFER = "TRANSFER", _("Transfer")


class TransactionType(models.TextChoices):
    EXPENSE = "EXPENSE", _("Expense")
    INCOME = "INCOME", _("Income")
    TRANSFER = "TRANSFER", _("Transfer")


class TransactionStatus(models.TextChoices):
    PENDING = "PENDING", _("Pending")
    POSTED = "POSTED", _("Posted")
    REVERSED = "REVERSED", _("Reversed")
    REFUNDED = "REFUNDED", _("Refunded")
    FAILED = "FAILED", _("Failed")
    EXCLUDED = "EXCLUDED", _("Excluded")


class TransactionSource(models.TextChoices):
    MANUAL = "MANUAL", _("Manual")
    ACCOUNT_AGGREGATOR = "ACCOUNT_AGGREGATOR", _("Account Aggregator")
    STATEMENT_IMPORT = "STATEMENT_IMPORT", _("Statement Import")
    SYSTEM_ADJUSTMENT = "SYSTEM_ADJUSTMENT", _("System Adjustment")


class PaymentMethod(models.TextChoices):
    CASH = "CASH", _("Cash")
    UPI = "UPI", _("UPI")
    CARD = "CARD", _("Card")
    NET_BANKING = "NET_BANKING", _("Net Banking")
    WALLET = "WALLET", _("Wallet")
    OTHER = "OTHER", _("Other")


class BudgetStatus(models.TextChoices):
    DRAFT = "DRAFT", _("Draft")
    ACTIVE = "ACTIVE", _("Active")
    CLOSED = "CLOSED", _("Closed")
