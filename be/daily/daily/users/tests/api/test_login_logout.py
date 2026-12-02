from __future__ import annotations

import pytest
from django.contrib.sessions.models import Session
from rest_framework import status
from rest_framework.test import APIClient

from daily.users.models import User
from daily.users.tests.api.conftest import csrf_headers
from daily.users.tests.factories import UserFactory

LOGIN_URL = "/api/v1/auth/login/"
LOGOUT_URL = "/api/v1/auth/logout/"
ME_URL = "/api/v1/auth/me/"


@pytest.mark.django_db
class TestLogin:
    def test_correct_credentials(self, api_client: APIClient, verified_user: User):
        response = api_client.post(
            LOGIN_URL,
            {"email": verified_user.email, "password": "Str0ng-P@ssw0rd!"},
            format="json",
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.data["email"] == verified_user.email
        assert "password" not in response.data
        assert api_client.session.session_key is not None

        me = api_client.get(ME_URL)
        assert me.status_code == status.HTTP_200_OK

    def test_incorrect_password(self, api_client: APIClient, verified_user: User):
        response = api_client.post(
            LOGIN_URL,
            {"email": verified_user.email, "password": "wrong-password"},
            format="json",
        )
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
        assert response.data["detail"] == (
            "Unable to log in with provided credentials."
        )

    def test_unknown_email(self, api_client: APIClient):
        response = api_client.post(
            LOGIN_URL,
            {"email": "nobody@example.com", "password": "Str0ng-P@ssw0rd!"},
            format="json",
        )
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
        assert response.data["detail"] == (
            "Unable to log in with provided credentials."
        )

    def test_inactive_account(self, api_client: APIClient):
        user = UserFactory.create(
            password="Str0ng-P@ssw0rd!",
            email_verified=True,
            is_active=False,
        )
        response = api_client.post(
            LOGIN_URL,
            {"email": user.email, "password": "Str0ng-P@ssw0rd!"},
            format="json",
        )
        # Inactive users fail authenticate() → generic invalid credentials.
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_unverified_email(self, api_client: APIClient, unverified_user: User):
        response = api_client.post(
            LOGIN_URL,
            {"email": unverified_user.email, "password": "Str0ng-P@ssw0rd!"},
            format="json",
        )
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.data["code"] == "email_not_verified"

    def test_session_fixation_protection(
        self,
        api_client: APIClient,
        verified_user: User,
    ):
        api_client.get("/api/v1/auth/csrf/")
        pre_login_key = api_client.session.session_key
        response = api_client.post(
            LOGIN_URL,
            {"email": verified_user.email, "password": "Str0ng-P@ssw0rd!"},
            format="json",
        )
        assert response.status_code == status.HTTP_200_OK
        assert api_client.session.session_key != pre_login_key

    def test_rate_limiting(self, api_client: APIClient, verified_user: User):
        from unittest.mock import patch

        from rest_framework.throttling import AnonRateThrottle

        from daily.users.api.auth.views import LoginView

        class BurstLoginThrottle(AnonRateThrottle):
            rate = "2/min"

        with patch.object(LoginView, "throttle_classes", [BurstLoginThrottle]):
            for _ in range(2):
                api_client.post(
                    LOGIN_URL,
                    {"email": verified_user.email, "password": "wrong"},
                    format="json",
                )
            response = api_client.post(
                LOGIN_URL,
                {"email": verified_user.email, "password": "wrong"},
                format="json",
            )
        assert response.status_code == status.HTTP_429_TOO_MANY_REQUESTS


@pytest.mark.django_db
class TestLogout:
    def test_successful_logout(self, csrf_api_client: APIClient, verified_user: User):
        csrf_api_client.force_login(verified_user)
        headers = csrf_headers(csrf_api_client)
        session_key = csrf_api_client.session.session_key
        response = csrf_api_client.post(LOGOUT_URL, {}, format="json", **headers)
        assert response.status_code == status.HTTP_200_OK
        assert not Session.objects.filter(session_key=session_key).exists()

        me = csrf_api_client.get(ME_URL)
        assert me.status_code in {
            status.HTTP_401_UNAUTHORIZED,
            status.HTTP_403_FORBIDDEN,
        }

    def test_unauthenticated_logout(self, csrf_api_client: APIClient):
        headers = csrf_headers(csrf_api_client)
        response = csrf_api_client.post(LOGOUT_URL, {}, format="json", **headers)
        assert response.status_code in {
            status.HTTP_401_UNAUTHORIZED,
            status.HTTP_403_FORBIDDEN,
        }

    def test_csrf_required_on_logout(
        self,
        csrf_api_client: APIClient,
        verified_user: User,
    ):
        csrf_api_client.force_login(verified_user)
        # No CSRF header → should fail
        response = csrf_api_client.post(LOGOUT_URL, {}, format="json")
        assert response.status_code == status.HTTP_403_FORBIDDEN


@pytest.mark.django_db
class TestAuthMe:
    def test_unauthenticated(self, api_client: APIClient):
        response = api_client.get(ME_URL)
        assert response.status_code in {
            status.HTTP_401_UNAUTHORIZED,
            status.HTTP_403_FORBIDDEN,
        }

    def test_authenticated(self, api_client: APIClient, verified_user: User):
        api_client.force_login(verified_user)
        response = api_client.get(ME_URL)
        assert response.status_code == status.HTTP_200_OK
        assert response.data["id"] == verified_user.pk
        assert response.data["email_verified"] is True
        assert "password" not in str(response.data)

    def test_session_persists(self, api_client: APIClient, verified_user: User):
        api_client.post(
            LOGIN_URL,
            {"email": verified_user.email, "password": "Str0ng-P@ssw0rd!"},
            format="json",
        )
        assert api_client.get(ME_URL).status_code == status.HTTP_200_OK
        assert api_client.get("/api/v1/users/me/").status_code == status.HTTP_200_OK
