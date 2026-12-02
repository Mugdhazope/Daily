from __future__ import annotations

from typing import TYPE_CHECKING

import pytest
from rest_framework import status
from rest_framework.test import APIClient

from daily.users.api.auth.serializers import ensure_preferences
from daily.users.api.auth.serializers import ensure_profile

if TYPE_CHECKING:
    from daily.users.models import User


@pytest.mark.django_db
class TestCurrentUserProfileView:
    def test_requires_auth(self, api_client: APIClient):
        response = api_client.get("/api/v1/users/me/")
        assert response.status_code == status.HTTP_403_FORBIDDEN

    def test_get_own_profile(self, api_client: APIClient, verified_user: User):
        api_client.force_login(verified_user)
        response = api_client.get("/api/v1/users/me/")
        assert response.status_code == status.HTTP_200_OK
        assert response.data["email"] == verified_user.email
        assert response.data["timezone"] == "Asia/Kolkata"
        assert response.data["currency"] == "INR"
        assert "password" not in response.data

    def test_patch_allowed_fields(self, api_client: APIClient, verified_user: User):
        api_client.force_login(verified_user)
        response = api_client.patch(
            "/api/v1/users/me/",
            {"display_name": "Mugdha", "timezone": "Asia/Dubai"},
            format="json",
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.data["display_name"] == "Mugdha"
        assert response.data["timezone"] == "Asia/Dubai"
        verified_user.refresh_from_db()
        assert verified_user.name == "Mugdha"

    def test_cannot_patch_protected_fields(
        self,
        api_client: APIClient,
        verified_user: User,
    ):
        api_client.force_login(verified_user)
        response = api_client.patch(
            "/api/v1/users/me/",
            {"email": "hacker@example.com", "email_verified": True},
            format="json",
        )
        assert response.status_code == status.HTTP_200_OK
        verified_user.refresh_from_db()
        assert verified_user.email != "hacker@example.com"
        assert response.data["email"] == verified_user.email


@pytest.mark.django_db
class TestCurrentUserPreferencesView:
    def test_get_and_patch(self, api_client: APIClient, verified_user: User):
        api_client.force_login(verified_user)
        ensure_preferences(verified_user)
        response = api_client.get("/api/v1/users/preferences/")
        assert response.status_code == status.HTTP_200_OK
        assert response.data["locale"] == "en-IN"

        response = api_client.patch(
            "/api/v1/users/preferences/",
            {"notify_daily_summary": False, "locale": "hi-IN"},
            format="json",
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.data["notify_daily_summary"] is False
        assert response.data["locale"] == "hi-IN"

    def test_user_a_cannot_see_user_b(
        self,
        api_client: APIClient,
        verified_user: User,
    ):
        from daily.users.tests.factories import UserFactory

        other = UserFactory.create(password="Str0ng-P@ssw0rd!", email_verified=True)
        ensure_profile(other)
        prefs = ensure_preferences(other)
        prefs.locale = "fr-FR"
        prefs.save()

        api_client.force_login(verified_user)
        response = api_client.get("/api/v1/users/preferences/")
        assert response.data["locale"] != "fr-FR"
