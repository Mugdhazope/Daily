from __future__ import annotations

from dataclasses import dataclass

from allauth.account.models import EmailAddress
from allauth.account.models import EmailConfirmation
from allauth.account.models import EmailConfirmationHMAC
from allauth.account import app_settings as allauth_settings
from django.core import signing
from django.http import HttpRequest

from daily.users.models import SecurityEvent
from daily.users.services.security import record_security_event


@dataclass(frozen=True)
class VerificationResult:
    ok: bool
    error: str | None = None
    code: str | None = None
    already_verified: bool = False


def _already_verified_from_key(key: str) -> bool:
    """HMAC keys exclude verified addresses; detect already-verified separately."""
    try:
        max_age = 60 * 60 * 24 * allauth_settings.EMAIL_CONFIRMATION_EXPIRE_DAYS
        pk = signing.loads(key, max_age=max_age, salt=allauth_settings.SALT)
        return EmailAddress.objects.filter(pk=pk, verified=True).exists()
    except (signing.SignatureExpired, signing.BadSignature, TypeError, ValueError):
        return False


def verify_email_key(*, request: HttpRequest, key: str) -> VerificationResult:
    if not key:
        return VerificationResult(
            ok=False,
            error="Invalid verification key.",
            code="invalid",
        )

    confirmation = EmailConfirmationHMAC.from_key(key)
    if confirmation is None:
        # Fallback for non-HMAC DB-backed confirmations (legacy).
        try:
            confirmation = EmailConfirmation.objects.get(key=key.lower())
        except EmailConfirmation.DoesNotExist:
            confirmation = None

    if confirmation is None:
        if _already_verified_from_key(key):
            return VerificationResult(
                ok=False,
                error="Email address is already verified.",
                code="already_verified",
                already_verified=True,
            )
        # Expired HMAC also returns None from from_key via SignatureExpired.
        try:
            signing.loads(
                key,
                max_age=60 * 60 * 24 * allauth_settings.EMAIL_CONFIRMATION_EXPIRE_DAYS,
                salt=allauth_settings.SALT,
            )
        except signing.SignatureExpired:
            return VerificationResult(
                ok=False,
                error="Verification key has expired.",
                code="expired",
            )
        except (signing.BadSignature, TypeError, ValueError):
            pass
        return VerificationResult(
            ok=False,
            error="Invalid verification key.",
            code="invalid",
        )

    if isinstance(confirmation, EmailConfirmation) and confirmation.key_expired():
        return VerificationResult(
            ok=False,
            error="Verification key has expired.",
            code="expired",
        )

    email_address = confirmation.confirm(request)
    if email_address is None:
        # confirm() returns None when already verified (HMAC) or expired DB key.
        if getattr(confirmation, "email_address", None) and confirmation.email_address.verified:
            return VerificationResult(
                ok=False,
                error="Email address is already verified.",
                code="already_verified",
                already_verified=True,
            )
        return VerificationResult(
            ok=False,
            error="Invalid verification key.",
            code="invalid",
        )

    record_security_event(
        event_type=SecurityEvent.EventType.EMAIL_VERIFIED,
        user=email_address.user,
        request=request,
        metadata={"email": email_address.email},
    )
    return VerificationResult(ok=True)
