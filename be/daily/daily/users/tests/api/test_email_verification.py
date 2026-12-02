from __future__ import annotations

from unittest import mock

import pytest
from allauth.account import app_settings as allauth_settings
from allauth.account.models import EmailAddress
from allauth.account.models import EmailConfirmationHMAC
from django.core import signing
from rest_framework import status
from rest_framework.test import APIClient

from daily.users.models import User

VERIFY_URL = "/api/v1/auth/email/verify/"
REGISTER_URL = "/api/v1/auth/register/"


@pytest.mark.django_db
class TestEmailVerification:
    def test_valid_token(self, api_client: APIClient, unverified_user: User):
        email_address = EmailAddress.objects.get(user=unverified_user)
        key = EmailConfirmationHMAC(email_address).key
        response = api_client.post(VERIFY_URL, {"key": key}, format="json")
        assert response.status_code == status.HTTP_200_OK
        email_address.refresh_from_db()
        assert email_address.verified is True

    def test_invalid_token(self, api_client: APIClient):
        response = api_client.post(VERIFY_URL, {"key": "not-a-real-key"}, format="json")
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.data["code"] == "invalid"

    def test_expired_token(self, api_client: APIClient, unverified_user: User):
        email_address = EmailAddress.objects.get(user=unverified_user)
        key = signing.dumps(obj=email_address.pk, salt=allauth_settings.SALT)
        with (
            mock.patch(
                "allauth.account.models.EmailConfirmationHMAC.from_key",
                return_value=None,
            ),
            mock.patch(
                "daily.users.services.email_verification.signing.loads",
                side_effect=signing.SignatureExpired("expired"),
            ),
        ):
            response = api_client.post(VERIFY_URL, {"key": key}, format="json")
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.data["code"] == "expired"

    def test_reused_and_already_verified(
        self,
        api_client: APIClient,
        unverified_user: User,
    ):
        email_address = EmailAddress.objects.get(user=unverified_user)
        key = EmailConfirmationHMAC(email_address).key
        assert api_client.post(VERIFY_URL, {"key": key}, format="json").status_code == (
            status.HTTP_200_OK
        )
        response = api_client.post(VERIFY_URL, {"key": key}, format="json")
        assert response.status_code == status.HTTP_409_CONFLICT
        assert response.data["code"] == "already_verified"

    def test_registration_does_not_auto_verify(self, api_client: APIClient):
        response = api_client.post(
            REGISTER_URL,
            {
                "email": "verifyme@example.com",
                "password": "Str0ng-P@ssw0rd!",
                "password_confirm": "Str0ng-P@ssw0rd!",
            },
            format="json",
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data["email_verified"] is False
        user = User.objects.get(email="verifyme@example.com")
        assert EmailAddress.objects.get(user=user).verified is False
