from __future__ import annotations

from unittest.mock import patch

import pytest
from allauth.account.models import EmailAddress
from django.core import mail
from rest_framework import status
from rest_framework.test import APIClient

from daily.users.models import User
from daily.users.models import UserPreference
from daily.users.models import UserProfile
from daily.users.tests.factories import UserFactory

REGISTER_URL = "/api/v1/auth/register/"


@pytest.mark.django_db
class TestRegistration:
    def test_successful_registration(self, api_client: APIClient):
        response = api_client.post(
            REGISTER_URL,
            {
                "email": "new.user@example.com",
                "password": "Str0ng-P@ssw0rd!",
                "password_confirm": "Str0ng-P@ssw0rd!",
                "display_name": "New User",
            },
            format="json",
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data["email"] == "new.user@example.com"
        assert response.data["email_verified"] is False
        assert response.data["timezone"] == "Asia/Kolkata"
        assert response.data["currency"] == "INR"
        assert "password" not in response.data

        user = User.objects.get(email="new.user@example.com")
        assert user.check_password("Str0ng-P@ssw0rd!")
        assert UserProfile.objects.filter(user=user).exists()
        assert UserPreference.objects.filter(user=user).exists()
        email_addr = EmailAddress.objects.get(user=user)
        assert email_addr.verified is False
        assert email_addr.primary is True
        assert len(mail.outbox) == 1

    def test_duplicate_email(self, api_client: APIClient):
        UserFactory.create(email="taken@example.com", email_verified=True)
        response = api_client.post(
            REGISTER_URL,
            {
                "email": "taken@example.com",
                "password": "Str0ng-P@ssw0rd!",
                "password_confirm": "Str0ng-P@ssw0rd!",
            },
            format="json",
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "email" in response.data

    def test_invalid_email(self, api_client: APIClient):
        response = api_client.post(
            REGISTER_URL,
            {
                "email": "not-an-email",
                "password": "Str0ng-P@ssw0rd!",
                "password_confirm": "Str0ng-P@ssw0rd!",
            },
            format="json",
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_missing_fields(self, api_client: APIClient):
        response = api_client.post(REGISTER_URL, {}, format="json")
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_password_mismatch(self, api_client: APIClient):
        response = api_client.post(
            REGISTER_URL,
            {
                "email": "mismatch@example.com",
                "password": "Str0ng-P@ssw0rd!",
                "password_confirm": "Different-P@ss1!",
            },
            format="json",
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "password_confirm" in response.data

    def test_weak_password(self, api_client: APIClient):
        response = api_client.post(
            REGISTER_URL,
            {
                "email": "weak@example.com",
                "password": "123",
                "password_confirm": "123",
            },
            format="json",
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "password" in response.data

    def test_email_normalisation(self, api_client: APIClient):
        response = api_client.post(
            REGISTER_URL,
            {
                "email": "  Mixed.Case@Example.COM ",
                "password": "Str0ng-P@ssw0rd!",
                "password_confirm": "Str0ng-P@ssw0rd!",
            },
            format="json",
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data["email"] == "mixed.case@example.com"
        assert User.objects.filter(email="mixed.case@example.com").exists()

    def test_atomicity_when_profile_creation_fails(self, api_client: APIClient):
        with patch(
            "daily.users.services.registration.UserProfile.objects.create",
            side_effect=RuntimeError("boom"),
        ):
            with pytest.raises(RuntimeError):
                api_client.post(
                    REGISTER_URL,
                    {
                        "email": "atomic@example.com",
                        "password": "Str0ng-P@ssw0rd!",
                        "password_confirm": "Str0ng-P@ssw0rd!",
                    },
                    format="json",
                )
        assert not User.objects.filter(email="atomic@example.com").exists()
