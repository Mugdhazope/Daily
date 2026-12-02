from rest_framework import serializers

from daily.categories.models import Category


class CategorySerializer(serializers.ModelSerializer[Category]):
    class Meta:
        model = Category
        fields = [
            "id",
            "name",
            "icon_key",
            "spending_group",
            "colour",
            "is_system",
            "is_active",
        ]
        read_only_fields = fields
