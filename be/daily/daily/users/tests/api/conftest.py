from __future__ import annotations

import pytest
from django.middleware.csrf import get_token
from rest_framework.test import APIClient

from daily.users.tests.factories import UserFactory


@pytest.fixture
def api_client() -> APIClient:
    return APIClient()


@pytest.fixture
def csrf_api_client() -> APIClient:
    client = APIClient(enforce_csrf_checks=True)
    return client


@pytest.fixture
def verified_user(db):
    return UserFactory.create(password="Str0ng-P@ssw0rd!", email_verified=True)


@pytest.fixture
def unverified_user(db):
    return UserFactory.create(password="Str0ng-P@ssw0rd!", email_verified=False)


def login_session(client: APIClient, email: str, password: str):
    return client.post(
        "/api/v1/auth/login/",
        {"email": email, "password": password},
        format="json",
    )


def csrf_headers(client: APIClient) -> dict[str, str]:
    response = client.get("/api/v1/auth/csrf/")
    token = response.data["csrfToken"]
    # Also ensure cookie is present for Django's CSRF check.
    return {"HTTP_X_CSRFTOKEN": token}
