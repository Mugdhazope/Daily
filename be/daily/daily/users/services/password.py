from __future__ import annotations

from django.conf import settings
from django.contrib.auth import update_session_auth_hash
from django.contrib.auth.forms import PasswordResetForm
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.http import HttpRequest
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode

from daily.users.models import SecurityEvent
from daily.users.models import User
from daily.users.services.security import flush_other_sessions
from daily.users.services.security import record_security_event


def change_password(
    *,
    request: HttpRequest,
    user: User,
    current_password: str,
    new_password: str,
) -> None:
    if not user.check_password(current_password):
        raise DjangoValidationError(
            {"current_password": ["Current password is incorrect."]},
        )

    try:
        validate_password(new_password, user=user)
    except DjangoValidationError as exc:
        raise DjangoValidationError({"new_password": list(exc.messages)}) from exc

    user.set_password(new_password)
    user.save(update_fields=["password"])
    update_session_auth_hash(request, user)
    flush_other_sessions(user, request.session.session_key)
    record_security_event(
        event_type=SecurityEvent.EventType.PASSWORD_CHANGED,
        user=user,
        request=request,
    )


def request_password_reset(*, request: HttpRequest, email: str) -> None:
    """
    Always succeeds from the caller's perspective.

    Sends a reset email only when a matching active user exists.
    """
    normalized = User.objects.normalize_email(email).strip().lower()
    form = PasswordResetForm(data={"email": normalized})
    if form.is_valid():
        form.save(
            request=request,
            use_https=request.is_secure(),
            email_template_name="registration/password_reset_email.html",
            subject_template_name="registration/password_reset_subject.txt",
            from_email=getattr(settings, "DEFAULT_FROM_EMAIL", None),
        )
        user = User.objects.filter(email__iexact=normalized).first()
        if user is not None:
            record_security_event(
                event_type=SecurityEvent.EventType.PASSWORD_RESET_REQUESTED,
                user=user,
                request=request,
            )


def reset_password_confirm(
    *,
    request: HttpRequest,
    uidb64: str,
    token: str,
    new_password: str,
) -> User:
    try:
        uid = force_str(urlsafe_base64_decode(uidb64))
        user = User.objects.get(pk=uid)
    except (TypeError, ValueError, OverflowError, User.DoesNotExist) as exc:
        raise DjangoValidationError(
            {"token": ["Invalid or expired password reset token."]},
        ) from exc

    if not default_token_generator.check_token(user, token):
        raise DjangoValidationError(
            {"token": ["Invalid or expired password reset token."]},
        )

    try:
        validate_password(new_password, user=user)
    except DjangoValidationError as exc:
        raise DjangoValidationError({"new_password": list(exc.messages)}) from exc

    user.set_password(new_password)
    user.save(update_fields=["password"])
    # Invalidate all sessions and the single-use token (token bound to password).
    flush_other_sessions(user, current_session_key=None)
    record_security_event(
        event_type=SecurityEvent.EventType.PASSWORD_RESET_COMPLETED,
        user=user,
        request=request,
    )
    return user
