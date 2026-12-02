from django.db import migrations

SYSTEM_CATEGORIES = [
    {
        "name": "Food",
        "icon_key": "food",
        "spending_group": "DAILY",
        "colour": "#D69B37",
    },
    {
        "name": "Coffee",
        "icon_key": "coffee",
        "spending_group": "DAILY",
        "colour": "#8B6914",
    },
    {
        "name": "Travel",
        "icon_key": "travel",
        "spending_group": "DAILY",
        "colour": "#635BFF",
    },
    {
        "name": "Shopping",
        "icon_key": "shopping",
        "spending_group": "LIFESTYLE",
        "colour": "#D65C65",
    },
    {
        "name": "Entertainment",
        "icon_key": "entertainment",
        "spending_group": "LIFESTYLE",
        "colour": "#7C5CFC",
    },
    {
        "name": "Lifestyle",
        "icon_key": "lifestyle",
        "spending_group": "LIFESTYLE",
        "colour": "#E07A5F",
    },
    {
        "name": "Personal Care",
        "icon_key": "personal_care",
        "spending_group": "LIFESTYLE",
        "colour": "#C77DFF",
    },
    {
        "name": "Bills",
        "icon_key": "bills",
        "spending_group": "FIXED",
        "colour": "#169B72",
    },
    {
        "name": "Income",
        "icon_key": "income",
        "spending_group": "INCOME",
        "colour": "#169B72",
    },
    {
        "name": "Other",
        "icon_key": "other",
        "spending_group": "DAILY",
        "colour": "#858B98",
    },
    {
        "name": "Transfer",
        "icon_key": "transfer",
        "spending_group": "TRANSFER",
        "colour": "#858B98",
    },
]


def seed_categories(apps, schema_editor):
    Category = apps.get_model("categories", "Category")
    for row in SYSTEM_CATEGORIES:
        Category.objects.update_or_create(
            icon_key=row["icon_key"],
            is_system=True,
            defaults={
                "user": None,
                "name": row["name"],
                "spending_group": row["spending_group"],
                "colour": row["colour"],
                "is_active": True,
            },
        )


def unseed_categories(apps, schema_editor):
    Category = apps.get_model("categories", "Category")
    Category.objects.filter(is_system=True).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("categories", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_categories, unseed_categories),
    ]
