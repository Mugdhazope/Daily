from django.contrib import admin

from daily.transactions.models import Transaction
from daily.transactions.models import TransactionCorrection


class TransactionCorrectionInline(admin.TabularInline):
    model = TransactionCorrection
    extra = 0
    readonly_fields = [
        "actor",
        "previous_category",
        "new_category",
        "previous_budget_group",
        "new_budget_group",
        "reason",
        "created_at",
    ]
    can_delete = False


@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "user",
        "amount",
        "currency",
        "transaction_type",
        "budget_group",
        "transaction_status",
        "is_excluded",
        "transaction_at",
    ]
    list_filter = ["budget_group", "transaction_type", "source", "is_excluded"]
    search_fields = ["merchant", "narration", "user__email"]
    raw_id_fields = ["user", "category", "related_transaction"]
    inlines = [TransactionCorrectionInline]


@admin.register(TransactionCorrection)
class TransactionCorrectionAdmin(admin.ModelAdmin):
    list_display = ["transaction", "actor", "previous_budget_group", "new_budget_group", "created_at"]
    raw_id_fields = ["transaction", "actor", "previous_category", "new_category"]
