from __future__ import annotations

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from daily.users.models import User
from daily.users.models import UserPreference
from daily.users.models import UserProfile
from daily.users.services.auth_session import email_is_verified


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    password_confirm = serializers.CharField(write_only=True, trim_whitespace=False)
    display_name = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=255,
        default="",
    )

    def validate_email(self, value: str) -> str:
        return value.strip().lower()

    def validate(self, attrs: dict) -> dict:
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError(
                {"password_confirm": ["Passwords do not match."]},
            )
        try:
            validate_password(attrs["password"])
        except DjangoValidationError as exc:
            raise serializers.ValidationError(
                {"password": list(exc.messages)},
            ) from exc
        return attrs


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_email(self, value: str) -> str:
        return value.strip().lower()


class PasswordChangeSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True, trim_whitespace=False)
    new_password = serializers.CharField(write_only=True, trim_whitespace=False)
    new_password_confirm = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs: dict) -> dict:
        if attrs["new_password"] != attrs["new_password_confirm"]:
            raise serializers.ValidationError(
                {"new_password_confirm": ["Passwords do not match."]},
            )
        return attrs


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value: str) -> str:
        return value.strip().lower()


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(write_only=True, trim_whitespace=False)
    new_password_confirm = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs: dict) -> dict:
        if attrs["new_password"] != attrs["new_password_confirm"]:
            raise serializers.ValidationError(
                {"new_password_confirm": ["Passwords do not match."]},
            )
        return attrs


class EmailVerifySerializer(serializers.Serializer):
    key = serializers.CharField()


class AuthUserSerializer(serializers.Serializer):
    id = serializers.IntegerField(source="pk")
    email = serializers.EmailField()
    display_name = serializers.SerializerMethodField()
    email_verified = serializers.SerializerMethodField()
    date_joined = serializers.DateTimeField()
    timezone = serializers.SerializerMethodField()
    currency = serializers.SerializerMethodField()

    def get_display_name(self, user: User) -> str:
        profile = getattr(user, "profile", None)
        if profile and profile.display_name:
            return profile.display_name
        return user.name or ""

    def get_email_verified(self, user: User) -> bool:
        return email_is_verified(user)

    def get_timezone(self, user: User) -> str:
        profile = getattr(user, "profile", None)
        return profile.timezone if profile else "Asia/Kolkata"

    def get_currency(self, user: User) -> str:
        profile = getattr(user, "profile", None)
        return profile.currency if profile else "INR"


class UserProfileSerializer(serializers.ModelSerializer[UserProfile]):
    email = serializers.EmailField(source="user.email", read_only=True)
    email_verified = serializers.SerializerMethodField()
    date_joined = serializers.DateTimeField(source="user.date_joined", read_only=True)

    class Meta:
        model = UserProfile
        fields = [
            "email",
            "display_name",
            "timezone",
            "currency",
            "avatar_initials",
            "email_verified",
            "date_joined",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "email",
            "email_verified",
            "date_joined",
            "created_at",
            "updated_at",
        ]

    def get_email_verified(self, profile: UserProfile) -> bool:
        return email_is_verified(profile.user)


class UserPreferenceSerializer(serializers.ModelSerializer[UserPreference]):
    class Meta:
        model = UserPreference
        fields = [
            "locale",
            "week_starts_on",
            "notify_daily_summary",
            "notify_budget_warnings",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]


def ensure_profile(user: User) -> UserProfile:
    profile, _ = UserProfile.objects.get_or_create(
        user=user,
        defaults={
            "display_name": user.name or user.email.split("@", maxsplit=1)[0],
            "timezone": "Asia/Kolkata",
            "currency": "INR",
        },
    )
    return profile


def ensure_preferences(user: User) -> UserPreference:
    prefs, _ = UserPreference.objects.get_or_create(user=user)
    return prefs
