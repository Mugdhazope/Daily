from __future__ import annotations

import pytest
from django.conf import settings
from rest_framework import status
from rest_framework.test import APIClient

from daily.users.models import User
from daily.users.tests.api.conftest import csrf_headers
from daily.users.tests.factories import UserFactory


@pytest.mark.django_db
class TestSecurity:
    def test_csrf_endpoint(self, api_client: APIClient):
        response = api_client.get("/api/v1/auth/csrf/")
        assert response.status_code == status.HTTP_200_OK
        assert "csrfToken" in response.data
        assert response.data["csrfToken"]

    def test_csrf_enforced_on_password_change(
        self,
        csrf_api_client: APIClient,
        verified_user: User,
    ):
        csrf_api_client.force_login(verified_user)
        response = csrf_api_client.post(
            "/api/v1/auth/password/change/",
            {
                "current_password": "Str0ng-P@ssw0rd!",
                "new_password": "N3w-Str0ng-P@ss!",
                "new_password_confirm": "N3w-Str0ng-P@ss!",
            },
            format="json",
        )
        assert response.status_code == status.HTTP_403_FORBIDDEN

        headers = csrf_headers(csrf_api_client)
        response = csrf_api_client.post(
            "/api/v1/auth/password/change/",
            {
                "current_password": "Str0ng-P@ssw0rd!",
                "new_password": "N3w-Str0ng-P@ss!",
                "new_password_confirm": "N3w-Str0ng-P@ss!",
            },
            format="json",
            **headers,
        )
        assert response.status_code == status.HTTP_200_OK

    def test_passwords_never_in_responses(
        self,
        api_client: APIClient,
        verified_user: User,
    ):
        api_client.force_login(verified_user)
        for url in (
            "/api/v1/auth/me/",
            "/api/v1/users/me/",
            "/api/v1/users/preferences/",
        ):
            body = str(api_client.get(url).data)
            assert "Str0ng" not in body
            assert "password" not in body.lower() or "password" not in api_client.get(
                url,
            ).data

    def test_user_isolation(self, api_client: APIClient, verified_user: User):
        other = UserFactory.create(
            password="Str0ng-P@ssw0rd!",
            email_verified=True,
            name="Other Person",
        )
        other.profile.display_name = "Secret Other"
        other.profile.save()

        api_client.force_login(verified_user)
        response = api_client.get("/api/v1/users/me/")
        assert response.data["display_name"] != "Secret Other"
        assert response.data["email"] == verified_user.email

    def test_session_cookie_httponly_configured(self):
        assert settings.SESSION_COOKIE_HTTPONLY is True
        assert settings.CSRF_COOKIE_HTTPONLY is True
        assert settings.SESSION_COOKIE_SAMESITE == "Lax"

    def test_argon2_preferred_in_base_hashers(self):
        # Test settings replace hashers with MD5 for speed; base config uses Argon2.
        from config.settings import base as base_settings

        assert base_settings.PASSWORD_HASHERS[0].endswith("Argon2PasswordHasher")

    def test_production_secure_cookies_configured(self):
        from pathlib import Path

        production_source = (
            Path(__file__).resolve().parents[4]
            / "config"
            / "settings"
            / "production.py"
        ).read_text()
        assert "SESSION_COOKIE_SECURE = True" in production_source
        assert "CSRF_COOKIE_SECURE = True" in production_source
        assert "DEBUG = True" not in production_source
