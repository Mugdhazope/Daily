from __future__ import annotations

from decimal import Decimal

import pytest
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient

from daily.categories.models import Category
from daily.common.enums import BudgetGroup
from daily.common.enums import TransactionStatus
from daily.dashboard.services import dashboard_month
from daily.transactions.models import Transaction
from daily.transactions.models import TransactionCorrection
from daily.transactions.tests.factories import TransactionFactory
from daily.users.tests.factories import UserFactory


@pytest.fixture
def verified_client(api_client: APIClient):
    user = UserFactory.create(password="Str0ng-P@ssw0rd!", email_verified=True)
    api_client.force_login(user)
    return api_client, user


@pytest.mark.django_db
class TestTransactionsAPI:
    def test_create_and_list(self, verified_client):
        client, user = verified_client
        food = Category.objects.get(icon_key="food", is_system=True)
        response = client.post(
            "/api/v1/transactions/",
            {
                "amount": "250.50",
                "category_id": food.pk,
                "transaction_at": timezone.now().isoformat(),
                "payment_method": "UPI",
                "merchant": "Cafe",
            },
            format="json",
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data["amount"] == "250.50"
        assert response.data["budget_group"] == "DAILY"
        assert "password" not in response.data

        listed = client.get("/api/v1/transactions/")
        assert listed.status_code == status.HTTP_200_OK
        assert len(listed.data) >= 1

    def test_idempotency_replay(self, verified_client):
        client, user = verified_client
        food = Category.objects.get(icon_key="food", is_system=True)
        payload = {
            "amount": "99.00",
            "category_id": food.pk,
            "transaction_at": timezone.now().isoformat(),
            "payment_method": "CASH",
        }
        headers = {"HTTP_IDEMPOTENCY_KEY": "idem-1"}
        first = client.post(
            "/api/v1/transactions/",
            payload,
            format="json",
            **headers,
        )
        second = client.post(
            "/api/v1/transactions/",
            payload,
            format="json",
            **headers,
        )
        assert first.status_code == status.HTTP_201_CREATED
        assert second.status_code == status.HTTP_200_OK
        assert first.data["id"] == second.data["id"]
        assert Transaction.objects.filter(user=user).count() == 1

    def test_idempotency_conflict(self, verified_client):
        client, _user = verified_client
        food = Category.objects.get(icon_key="food", is_system=True)
        headers = {"HTTP_IDEMPOTENCY_KEY": "idem-2"}
        client.post(
            "/api/v1/transactions/",
            {
                "amount": "10.00",
                "category_id": food.pk,
                "transaction_at": timezone.now().isoformat(),
                "payment_method": "UPI",
            },
            format="json",
            **headers,
        )
        conflict = client.post(
            "/api/v1/transactions/",
            {
                "amount": "20.00",
                "category_id": food.pk,
                "transaction_at": timezone.now().isoformat(),
                "payment_method": "UPI",
            },
            format="json",
            **headers,
        )
        assert conflict.status_code == status.HTTP_409_CONFLICT

    def test_ownership_isolation(self, verified_client):
        client, user = verified_client
        other = UserFactory.create(password="Str0ng-P@ssw0rd!", email_verified=True)
        foreign = TransactionFactory.create(user=other)
        response = client.get(f"/api/v1/transactions/{foreign.pk}/")
        assert response.status_code == status.HTTP_404_NOT_FOUND

    def test_categorise_creates_correction(self, verified_client):
        client, user = verified_client
        tx = TransactionFactory.create(user=user, budget_group=BudgetGroup.DAILY)
        shopping = Category.objects.get(icon_key="shopping", is_system=True)
        response = client.post(
            f"/api/v1/transactions/{tx.pk}/categorise/",
            {"category_id": shopping.pk, "reason": "Was lifestyle"},
            format="json",
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.data["budget_group"] == "LIFESTYLE"
        assert response.data["user_category_override"] is True
        assert TransactionCorrection.objects.filter(transaction=tx).exists()

    def test_exclude_removes_from_month_totals(self, verified_client):
        client, user = verified_client
        tx = TransactionFactory.create(
            user=user,
            amount=Decimal("500.00"),
            budget_group=BudgetGroup.DAILY,
        )
        before = dashboard_month(user)
        assert Decimal(before["daily_spent"]) >= Decimal("500.00")
        response = client.post(f"/api/v1/transactions/{tx.pk}/exclude/", {}, format="json")
        assert response.status_code == status.HTTP_200_OK
        assert response.data["is_excluded"] is True
        after = dashboard_month(user)
        assert Decimal(after["daily_spent"]) == Decimal(before["daily_spent"]) - Decimal(
            "500.00",
        )

    def test_refund_does_not_inflate_spend(self, verified_client):
        _client, user = verified_client
        tx = TransactionFactory.create(
            user=user,
            amount=Decimal("300.00"),
            budget_group=BudgetGroup.DAILY,
        )
        before = Decimal(dashboard_month(user)["daily_spent"])
        tx.transaction_status = TransactionStatus.REFUNDED
        tx.save(update_fields=["transaction_status"])
        after = Decimal(dashboard_month(user)["daily_spent"])
        assert after == before - Decimal("300.00")

    def test_invalid_amount_rejected(self, verified_client):
        client, _user = verified_client
        food = Category.objects.get(icon_key="food", is_system=True)
        response = client.post(
            "/api/v1/transactions/",
            {
                "amount": "0",
                "category_id": food.pk,
                "transaction_at": timezone.now().isoformat(),
                "payment_method": "UPI",
            },
            format="json",
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST
