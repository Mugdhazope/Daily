from __future__ import annotations

from dataclasses import dataclass

from allauth.account.models import EmailAddress
from django.contrib.auth import authenticate
from django.contrib.auth import login as django_login
from django.contrib.auth import logout as django_logout
from django.http import HttpRequest

from daily.users.models import SecurityEvent
from daily.users.models import User
from daily.users.services.security import record_security_event

INVALID_CREDENTIALS = "Unable to log in with provided credentials."
EMAIL_NOT_VERIFIED = "Email address is not verified."
ACCOUNT_DISABLED = "Unable to log in with provided credentials."


@dataclass(frozen=True)
class AuthResult:
    ok: bool
    user: User | None = None
    error: str | None = None
    code: str | None = None


def email_is_verified(user: User) -> bool:
    return EmailAddress.objects.filter(
        user=user,
        email__iexact=user.email,
        verified=True,
    ).exists()


def login_user(*, request: HttpRequest, email: str, password: str) -> AuthResult:
    normalized_email = User.objects.normalize_email(email).strip().lower()
    if not normalized_email or not password:
        record_security_event(
            event_type=SecurityEvent.EventType.LOGIN_FAILURE,
            request=request,
            metadata={"reason": "missing_fields"},
        )
        return AuthResult(ok=False, error=INVALID_CREDENTIALS, code="invalid_credentials")

    user = authenticate(
        request,
        username=normalized_email,
        password=password,
    )

    if user is None:
        # Same message for unknown email and wrong password.
        record_security_event(
            event_type=SecurityEvent.EventType.LOGIN_FAILURE,
            request=request,
            metadata={"reason": "invalid_credentials"},
        )
        return AuthResult(ok=False, error=INVALID_CREDENTIALS, code="invalid_credentials")

    assert isinstance(user, User)

    if not user.is_active:
        record_security_event(
            event_type=SecurityEvent.EventType.LOGIN_FAILURE,
            user=user,
            request=request,
            metadata={"reason": "inactive"},
        )
        return AuthResult(ok=False, error=ACCOUNT_DISABLED, code="inactive")

    if not email_is_verified(user):
        record_security_event(
            event_type=SecurityEvent.EventType.LOGIN_FAILURE,
            user=user,
            request=request,
            metadata={"reason": "unverified_email"},
        )
        return AuthResult(ok=False, error=EMAIL_NOT_VERIFIED, code="email_not_verified")

    # Session fixation protection: cycle the session key on login.
    django_login(request, user)
    request.session.cycle_key()

    record_security_event(
        event_type=SecurityEvent.EventType.LOGIN_SUCCESS,
        user=user,
        request=request,
    )
    return AuthResult(ok=True, user=user)


def logout_user(*, request: HttpRequest) -> None:
    django_logout(request)
