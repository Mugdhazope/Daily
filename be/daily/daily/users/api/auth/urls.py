from django.urls import path

from daily.users.api.auth.views import CsrfView
from daily.users.api.auth.views import EmailVerifyView
from daily.users.api.auth.views import LoginView
from daily.users.api.auth.views import LogoutView
from daily.users.api.auth.views import MeView
from daily.users.api.auth.views import PasswordChangeView
from daily.users.api.auth.views import PasswordResetConfirmView
from daily.users.api.auth.views import PasswordResetRequestView
from daily.users.api.auth.views import RegisterView

app_name = "auth"

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("login/", LoginView.as_view(), name="login"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("me/", MeView.as_view(), name="me"),
    path("csrf/", CsrfView.as_view(), name="csrf"),
    path("password/change/", PasswordChangeView.as_view(), name="password-change"),
    path("password/reset/", PasswordResetRequestView.as_view(), name="password-reset"),
    path(
        "password/reset/confirm/",
        PasswordResetConfirmView.as_view(),
        name="password-reset-confirm",
    ),
    path("email/verify/", EmailVerifyView.as_view(), name="email-verify"),
]
