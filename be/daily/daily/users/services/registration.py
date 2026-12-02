from __future__ import annotations

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.http import HttpRequest

from allauth.account.models import EmailAddress

from daily.users.models import User
from daily.users.models import UserPreference
from daily.users.models import UserProfile


def _initials_from_name(display_name: str, email: str) -> str:
    source = display_name.strip() or email.split("@", maxsplit=1)[0]
    parts = [p for p in source.replace(".", " ").replace("_", " ").split() if p]
    if not parts:
        return "U"
    if len(parts) == 1:
        return parts[0][:2].upper()
    return f"{parts[0][0]}{parts[-1][0]}".upper()


def register_user(
    *,
    email: str,
    password: str,
    request: HttpRequest | None = None,
    display_name: str = "",
) -> User:
    """
    Create a user with profile, preferences, and an unverified primary email.

    Does not create a session. Sends an email verification message when possible.
    """
    normalized_email = User.objects.normalize_email(email).strip().lower()
    if not normalized_email:
        raise DjangoValidationError({"email": ["This field is required."]})

    if User.objects.filter(email__iexact=normalized_email).exists():
        raise DjangoValidationError(
            {"email": ["A user with this email already exists."]},
        )

    try:
        validate_password(password)
    except DjangoValidationError as exc:
        raise DjangoValidationError({"password": list(exc.messages)}) from exc

    name = display_name.strip()
    initials = _initials_from_name(name, normalized_email)

    with transaction.atomic():
        user = User.objects.create_user(
            email=normalized_email,
            password=password,
            name=name,
        )
        UserProfile.objects.create(
            user=user,
            display_name=name or normalized_email.split("@", maxsplit=1)[0],
            timezone="Asia/Kolkata",
            currency="INR",
            avatar_initials=initials,
        )
        UserPreference.objects.create(user=user)
        email_address = EmailAddress.objects.create(
            user=user,
            email=normalized_email,
            primary=True,
            verified=False,
        )

    # Send outside the atomic block so a mail failure does not roll back the account.
    # Verification remains false until the user confirms.
    if request is not None:
        email_address.send_confirmation(request, signup=True)

    return user
