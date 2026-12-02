from django.contrib import admin

from daily.audit.models import AuditEvent


@admin.register(AuditEvent)
class AuditEventAdmin(admin.ModelAdmin):
    list_display = ["action", "entity_type", "entity_id", "target_user", "created_at"]
    list_filter = ["action", "entity_type"]
    search_fields = ["entity_id", "target_user__email"]
    readonly_fields = [
        "actor_user",
        "target_user",
        "action",
        "entity_type",
        "entity_id",
        "request_id",
        "metadata",
        "created_at",
    ]

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False
