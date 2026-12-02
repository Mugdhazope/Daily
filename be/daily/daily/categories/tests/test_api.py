from __future__ import annotations

import pytest
from rest_framework import status
from rest_framework.test import APIClient

from daily.categories.models import Category
from daily.users.tests.factories import UserFactory


@pytest.mark.django_db
class TestCategoriesAPI:
    def test_requires_auth(self, api_client: APIClient):
        assert api_client.get("/api/v1/categories/").status_code in {
            status.HTTP_401_UNAUTHORIZED,
            status.HTTP_403_FORBIDDEN,
        }

    def test_lists_system_categories(self, api_client: APIClient):
        user = UserFactory.create(password="Str0ng-P@ssw0rd!", email_verified=True)
        api_client.force_login(user)
        response = api_client.get("/api/v1/categories/")
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) >= 10
        income = next(c for c in response.data if c["icon_key"] == "income")
        assert income["spending_group"] == "INCOME"
        assert Category.objects.filter(is_system=True, is_active=True).count() >= 10
