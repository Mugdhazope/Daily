from __future__ import annotations

import pytest
from rest_framework import status
from rest_framework.test import APIClient

from daily.budgets.models import MonthlyBudget
from daily.budgets.services import current_month_start
from daily.users.tests.factories import UserFactory


@pytest.fixture
def verified_client(api_client: APIClient):
    user = UserFactory.create(password="Str0ng-P@ssw0rd!", email_verified=True)
    api_client.force_login(user)
    return api_client, user


@pytest.mark.django_db
class TestBudgetsAPI:
    def test_create_current_and_patch(self, verified_client):
        client, user = verified_client
        response = client.post(
            "/api/v1/budgets/",
            {
                "planned_monthly_budget": "60000.00",
                "planned_income": "100000.00",
                "daily_allocation": "30000.00",
                "lifestyle_allocation": "12000.00",
                "fixed_allocation": "18000.00",
            },
            format="json",
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data["planned_monthly_budget"] == "60000.00"
        assert len(response.data["allocations"]) == 3

        current = client.get("/api/v1/budgets/current/")
        assert current.status_code == status.HTTP_200_OK
        assert current.data["id"] == response.data["id"]

        patched = client.patch(
            f"/api/v1/budgets/{response.data['id']}/",
            {"planned_income": "110000.00"},
            format="json",
        )
        assert patched.status_code == status.HTTP_200_OK
        assert patched.data["planned_income"] == "110000.00"

    def test_duplicate_month_rejected(self, verified_client):
        client, user = verified_client
        payload = {
            "planned_monthly_budget": "10000.00",
            "daily_allocation": "5000.00",
            "lifestyle_allocation": "2000.00",
            "fixed_allocation": "3000.00",
        }
        assert client.post("/api/v1/budgets/", payload, format="json").status_code == (
            status.HTTP_201_CREATED
        )
        dup = client.post("/api/v1/budgets/", payload, format="json")
        assert dup.status_code == status.HTTP_400_BAD_REQUEST

    def test_allocation_sum_validation(self, verified_client):
        client, _user = verified_client
        response = client.post(
            "/api/v1/budgets/",
            {
                "planned_monthly_budget": "10000.00",
                "daily_allocation": "5000.00",
                "lifestyle_allocation": "5000.00",
                "fixed_allocation": "5000.00",
            },
            format="json",
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_cannot_access_other_user_budget(self, verified_client):
        client, _user = verified_client
        other = UserFactory.create(password="Str0ng-P@ssw0rd!", email_verified=True)
        budget = MonthlyBudget.objects.create(
            user=other,
            month=current_month_start(other),
            planned_monthly_budget="1000.00",
        )
        response = client.patch(
            f"/api/v1/budgets/{budget.pk}/",
            {"planned_income": "1.00"},
            format="json",
        )
        assert response.status_code == status.HTTP_404_NOT_FOUND
