from __future__ import annotations

import re

import pytest
from django.contrib.auth.tokens import default_token_generator
from django.core import mail
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework import status
from rest_framework.test import APIClient

from daily.users.models import SecurityEvent
from daily.users.models import User
from daily.users.tests.api.conftest import csrf_headers
from daily.users.tests.factories import UserFactory

CHANGE_URL = "/api/v1/auth/password/change/"
RESET_URL = "/api/v1/auth/password/reset/"
RESET_CONFIRM_URL = "/api/v1/auth/password/reset/confirm/"
LOGIN_URL = "/api/v1/auth/login/"


def _extract_uid_token(body: str) -> tuple[str, str]:
    uid = re.search(r"uid:\s*(\S+)", body)
    token = re.search(r"token:\s*(\S+)", body)
    assert uid and token
    return uid.group(1), token.group(1)


@pytest.mark.django_db
class TestPasswordChange:
    def test_change_password(
        self,
        csrf_api_client: APIClient,
        verified_user: User,
    ):
        csrf_api_client.force_login(verified_user)
        headers = csrf_headers(csrf_api_client)
        response = csrf_api_client.post(
            CHANGE_URL,
            {
                "current_password": "Str0ng-P@ssw0rd!",
                "new_password": "N3w-Str0ng-P@ss!",
                "new_password_confirm": "N3w-Str0ng-P@ss!",
            },
            format="json",
            **headers,
        )
        assert response.status_code == status.HTTP_200_OK
        verified_user.refresh_from_db()
        assert verified_user.check_password("N3w-Str0ng-P@ss!")
        assert SecurityEvent.objects.filter(
            user=verified_user,
            event_type=SecurityEvent.EventType.PASSWORD_CHANGED,
        ).exists()

        # Current session still works
        assert csrf_api_client.get("/api/v1/auth/me/").status_code == status.HTTP_200_OK

    def test_wrong_current_password(
        self,
        csrf_api_client: APIClient,
        verified_user: User,
    ):
        csrf_api_client.force_login(verified_user)
        headers = csrf_headers(csrf_api_client)
        response = csrf_api_client.post(
            CHANGE_URL,
            {
                "current_password": "nope",
                "new_password": "N3w-Str0ng-P@ss!",
                "new_password_confirm": "N3w-Str0ng-P@ss!",
            },
            format="json",
            **headers,
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
class TestPasswordReset:
    def test_valid_reset_request(self, api_client: APIClient, verified_user: User):
        response = api_client.post(
            RESET_URL,
            {"email": verified_user.email},
            format="json",
        )
        assert response.status_code == status.HTTP_200_OK
        assert len(mail.outbox) == 1
        assert SecurityEvent.objects.filter(
            user=verified_user,
            event_type=SecurityEvent.EventType.PASSWORD_RESET_REQUESTED,
        ).exists()

    def test_unknown_email_same_response(self, api_client: APIClient):
        response = api_client.post(
            RESET_URL,
            {"email": "missing@example.com"},
            format="json",
        )
        assert response.status_code == status.HTTP_200_OK
        assert len(mail.outbox) == 0

    def test_successful_reset_and_old_password_fails(
        self,
        api_client: APIClient,
        verified_user: User,
    ):
        api_client.post(RESET_URL, {"email": verified_user.email}, format="json")
        uid, token = _extract_uid_token(mail.outbox[0].body)

        response = api_client.post(
            RESET_CONFIRM_URL,
            {
                "uid": uid,
                "token": token,
                "new_password": "Reset-Str0ng-P@ss!",
                "new_password_confirm": "Reset-Str0ng-P@ss!",
            },
            format="json",
        )
        assert response.status_code == status.HTTP_200_OK
        verified_user.refresh_from_db()
        assert verified_user.check_password("Reset-Str0ng-P@ss!")
        assert not verified_user.check_password("Str0ng-P@ssw0rd!")

        # Old password no longer works
        login = api_client.post(
            LOGIN_URL,
            {"email": verified_user.email, "password": "Str0ng-P@ssw0rd!"},
            format="json",
        )
        assert login.status_code == status.HTTP_401_UNAUTHORIZED

        # Token reuse fails
        reuse = api_client.post(
            RESET_CONFIRM_URL,
            {
                "uid": uid,
                "token": token,
                "new_password": "Another-Str0ng-P@ss!",
                "new_password_confirm": "Another-Str0ng-P@ss!",
            },
            format="json",
        )
        assert reuse.status_code == status.HTTP_400_BAD_REQUEST

    def test_invalid_token(self, api_client: APIClient, verified_user: User):
        uid = urlsafe_base64_encode(force_bytes(verified_user.pk))
        response = api_client.post(
            RESET_CONFIRM_URL,
            {
                "uid": uid,
                "token": "invalid-token",
                "new_password": "Reset-Str0ng-P@ss!",
                "new_password_confirm": "Reset-Str0ng-P@ss!",
            },
            format="json",
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_expired_token(self, api_client: APIClient, verified_user: User, settings):
        uid = urlsafe_base64_encode(force_bytes(verified_user.pk))
        token = default_token_generator.make_token(verified_user)
        # Invalidate by changing password timestamp indirectly: change password.
        verified_user.set_password("Temp-Str0ng-P@ss!")
        verified_user.save()
        response = api_client.post(
            RESET_CONFIRM_URL,
            {
                "uid": uid,
                "token": token,
                "new_password": "Reset-Str0ng-P@ss!",
                "new_password_confirm": "Reset-Str0ng-P@ss!",
            },
            format="json",
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST
