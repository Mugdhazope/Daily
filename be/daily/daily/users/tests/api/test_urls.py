from __future__ import annotations

from django.urls import resolve
from django.urls import reverse


def test_auth_register():
    assert reverse("api:auth:register") == "/api/v1/auth/register/"
    assert resolve("/api/v1/auth/register/").view_name == "api:auth:register"


def test_auth_login():
    assert reverse("api:auth:login") == "/api/v1/auth/login/"


def test_auth_logout():
    assert reverse("api:auth:logout") == "/api/v1/auth/logout/"


def test_auth_me():
    assert reverse("api:auth:me") == "/api/v1/auth/me/"


def test_auth_csrf():
    assert reverse("api:auth:csrf") == "/api/v1/auth/csrf/"


def test_users_me():
    assert reverse("api:users-me") == "/api/v1/users/me/"


def test_users_preferences():
    assert reverse("api:users-preferences") == "/api/v1/users/preferences/"
