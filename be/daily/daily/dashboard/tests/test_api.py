from __future__ import annotations

from decimal import Decimal

import pytest
from rest_framework import status
from rest_framework.test import APIClient

from daily.common.enums import BudgetGroup
from daily.transactions.tests.factories import TransactionFactory
from daily.users.tests.factories import UserFactory


@pytest.mark.django_db
class TestDashboardAPI:
    def test_today_and_month(self, api_client: APIClient):
        user = UserFactory.create(password="Str0ng-P@ssw0rd!", email_verified=True)
        api_client.force_login(user)
        api_client.post(
            "/api/v1/budgets/",
            {
                "planned_monthly_budget": "30000.00",
                "daily_allocation": "15000.00",
                "lifestyle_allocation": "6000.00",
                "fixed_allocation": "9000.00",
            },
            format="json",
        )
        TransactionFactory.create(
            user=user,
            amount=Decimal("200.00"),
            budget_group=BudgetGroup.DAILY,
        )
        TransactionFactory.create(
            user=user,
            amount=Decimal("500.00"),
            budget_group=BudgetGroup.LIFESTYLE,
            category=__import__(
                "daily.categories.models",
                fromlist=["Category"],
            ).Category.objects.get(icon_key="shopping"),
        )

        today = api_client.get("/api/v1/dashboard/today/")
        assert today.status_code == status.HTTP_200_OK
        assert today.data["allowance"]["carryover"] == "0.00"
        assert today.data["allowance"]["boost"] == "0.00"
        assert Decimal(today.data["allowance"]["spent"]) >= Decimal("200.00")

        month = api_client.get("/api/v1/dashboard/month/")
        assert month.status_code == status.HTTP_200_OK
        assert Decimal(month.data["daily_spent"]) >= Decimal("200.00")
        assert Decimal(month.data["lifestyle_spent"]) >= Decimal("500.00")
        assert Decimal(month.data["total_spent"]) == (
            Decimal(month.data["daily_spent"])
            + Decimal(month.data["lifestyle_spent"])
            + Decimal(month.data["fixed_spent"])
        )

    def test_requires_auth(self, api_client: APIClient):
        assert api_client.get("/api/v1/dashboard/today/").status_code in {
            status.HTTP_401_UNAUTHORIZED,
            status.HTTP_403_FORBIDDEN,
        }
