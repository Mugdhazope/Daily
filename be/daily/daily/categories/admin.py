from django.contrib import admin

from daily.categories.models import Category


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ["name", "icon_key", "spending_group", "is_system", "is_active"]
    list_filter = ["spending_group", "is_system", "is_active"]
    search_fields = ["name", "icon_key"]
