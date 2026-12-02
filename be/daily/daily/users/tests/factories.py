from __future__ import annotations

from allauth.account.models import EmailAddress
from factory import Faker
from factory import SubFactory
from factory import post_generation
from factory.django import DjangoModelFactory

from daily.users.models import User
from daily.users.models import UserPreference
from daily.users.models import UserProfile


class UserFactory(DjangoModelFactory[User]):
    email = Faker("email")
    name = Faker("name")

    @post_generation
    def password(self: User, create: bool, extracted: str | None, **kwargs):  # noqa: FBT001
        password = (
            extracted
            if extracted
            else Faker(
                "password",
                length=42,
                special_chars=True,
                digits=True,
                upper_case=True,
                lower_case=True,
            ).evaluate(None, None, extra={"locale": None})
        )
        self.set_password(password)
        if create:
            self.save()

    @post_generation
    def email_verified(  # noqa: FBT001
        self: User,
        create: bool,
        extracted: bool | None,
        **kwargs,
    ):
        if not create:
            return
        verified = True if extracted is None else extracted
        EmailAddress.objects.update_or_create(
            user=self,
            email=self.email,
            defaults={"verified": verified, "primary": True},
        )

    @post_generation
    def with_profile(self: User, create: bool, extracted: bool | None, **kwargs):  # noqa: FBT001
        if not create:
            return
        if extracted is False:
            return
        UserProfile.objects.get_or_create(
            user=self,
            defaults={
                "display_name": self.name or self.email.split("@", maxsplit=1)[0],
                "timezone": "Asia/Kolkata",
                "currency": "INR",
            },
        )
        UserPreference.objects.get_or_create(user=self)

    class Meta:
        model = User
        django_get_or_create = ["email"]
        skip_postgeneration_save = True


class UserProfileFactory(DjangoModelFactory[UserProfile]):
    user = SubFactory(UserFactory)
    display_name = Faker("name")
    timezone = "Asia/Kolkata"
    currency = "INR"

    class Meta:
        model = UserProfile


class UserPreferenceFactory(DjangoModelFactory[UserPreference]):
    user = SubFactory(UserFactory)

    class Meta:
        model = UserPreference
