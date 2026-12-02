from rest_framework import serializers


class AllowanceBlockSerializer(serializers.Serializer):
    base = serializers.CharField()
    carryover = serializers.CharField()
    boost = serializers.CharField()
    spent = serializers.CharField()
    reserved = serializers.CharField()
    available = serializers.CharField()


class DashboardTodaySerializer(serializers.Serializer):
    date = serializers.CharField()
    currency = serializers.CharField()
    allowance = AllowanceBlockSerializer()
    bank_sync = serializers.DictField()
    notes = serializers.DictField()


class DashboardMonthSerializer(serializers.Serializer):
    month = serializers.CharField()
    currency = serializers.CharField()
    planned_monthly_budget = serializers.CharField()
    planned_income = serializers.CharField()
    total_spent = serializers.CharField()
    daily_spent = serializers.CharField()
    lifestyle_spent = serializers.CharField()
    fixed_spent = serializers.CharField()
    income_received = serializers.CharField()
    allocations = serializers.DictField()
    remaining_budget = serializers.CharField()
    transaction_count = serializers.IntegerField()
    notes = serializers.DictField()
