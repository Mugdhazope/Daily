from __future__ import annotations

from django.core.exceptions import ValidationError as DjangoValidationError
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from daily.users.api.auth.serializers import AuthUserSerializer
from daily.users.api.auth.serializers import EmailVerifySerializer
from daily.users.api.auth.serializers import LoginSerializer
from daily.users.api.auth.serializers import PasswordChangeSerializer
from daily.users.api.auth.serializers import PasswordResetConfirmSerializer
from daily.users.api.auth.serializers import PasswordResetRequestSerializer
from daily.users.api.auth.serializers import RegisterSerializer
from daily.users.api.auth.serializers import ensure_profile
from daily.users.services.auth_session import login_user
from daily.users.services.auth_session import logout_user
from daily.users.services.email_verification import verify_email_key
from daily.users.services.password import change_password
from daily.users.services.password import request_password_reset
from daily.users.services.password import reset_password_confirm
from daily.users.services.registration import register_user


class DetailSerializer(serializers.Serializer):
    detail = serializers.CharField()


class CsrfSerializer(serializers.Serializer):
    csrfToken = serializers.CharField()


class AuthErrorSerializer(serializers.Serializer):
    detail = serializers.CharField()
    code = serializers.CharField(required=False)


def _django_validation_to_response(exc: DjangoValidationError) -> Response:
    if hasattr(exc, "message_dict"):
        return Response(exc.message_dict, status=status.HTTP_400_BAD_REQUEST)
    return Response(
        {"detail": list(exc.messages)},
        status=status.HTTP_400_BAD_REQUEST,
    )


class AuthRegisterThrottle(ScopedRateThrottle):
    scope = "auth_register"


class AuthLoginThrottle(ScopedRateThrottle):
    scope = "auth_login"


class AuthResetThrottle(ScopedRateThrottle):
    scope = "auth_password_reset"


class RegisterView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [AuthRegisterThrottle, AnonRateThrottle]
    serializer_class = RegisterSerializer

    @extend_schema(
        tags=["Authentication"],
        summary="Register",
        request=RegisterSerializer,
        responses={201: AuthUserSerializer},
    )
    def post(self, request: Request) -> Response:
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            user = register_user(
                email=data["email"],
                password=data["password"],
                request=request,
                display_name=data.get("display_name", ""),
            )
        except DjangoValidationError as exc:
            return _django_validation_to_response(exc)

        ensure_profile(user)
        return Response(
            AuthUserSerializer(user).data,
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [AuthLoginThrottle, AnonRateThrottle]
    serializer_class = LoginSerializer

    @extend_schema(
        tags=["Authentication"],
        summary="Login",
        request=LoginSerializer,
        responses={
            200: AuthUserSerializer,
            401: AuthErrorSerializer,
            403: AuthErrorSerializer,
        },
    )
    def post(self, request: Request) -> Response:
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = login_user(
            request=request,
            email=serializer.validated_data["email"],
            password=serializer.validated_data["password"],
        )
        if not result.ok or result.user is None:
            status_code = status.HTTP_401_UNAUTHORIZED
            if result.code == "email_not_verified":
                status_code = status.HTTP_403_FORBIDDEN
            return Response(
                {"detail": result.error, "code": result.code},
                status=status_code,
            )
        ensure_profile(result.user)
        return Response(AuthUserSerializer(result.user).data)


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = DetailSerializer

    @extend_schema(
        tags=["Authentication"],
        summary="Logout",
        request=None,
        responses={200: DetailSerializer},
    )
    def post(self, request: Request) -> Response:
        logout_user(request=request)
        return Response({"detail": "Successfully logged out."})


class MeView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = AuthUserSerializer

    @extend_schema(
        tags=["Authentication"],
        summary="Current user",
        responses={200: AuthUserSerializer},
    )
    def get(self, request: Request) -> Response:
        ensure_profile(request.user)
        return Response(AuthUserSerializer(request.user).data)


@method_decorator(ensure_csrf_cookie, name="dispatch")
class CsrfView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    serializer_class = CsrfSerializer

    @extend_schema(
        tags=["Authentication"],
        summary="CSRF cookie and token",
        responses={200: CsrfSerializer},
    )
    def get(self, request: Request) -> Response:
        return Response({"csrfToken": get_token(request)})


class PasswordChangeView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = PasswordChangeSerializer

    @extend_schema(
        tags=["Authentication"],
        summary="Change password",
        request=PasswordChangeSerializer,
        responses={200: DetailSerializer},
    )
    def post(self, request: Request) -> Response:
        serializer = PasswordChangeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            change_password(
                request=request,
                user=request.user,
                current_password=serializer.validated_data["current_password"],
                new_password=serializer.validated_data["new_password"],
            )
        except DjangoValidationError as exc:
            return _django_validation_to_response(exc)
        return Response({"detail": "Password updated successfully."})


class PasswordResetRequestView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [AuthResetThrottle, AnonRateThrottle]
    serializer_class = PasswordResetRequestSerializer

    @extend_schema(
        tags=["Authentication"],
        summary="Request password reset",
        request=PasswordResetRequestSerializer,
        responses={200: DetailSerializer},
    )
    def post(self, request: Request) -> Response:
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        request_password_reset(
            request=request,
            email=serializer.validated_data["email"],
        )
        return Response(
            {
                "detail": (
                    "If an account exists for this email, "
                    "password reset instructions have been sent."
                ),
            },
        )


class PasswordResetConfirmView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [AuthResetThrottle, AnonRateThrottle]
    serializer_class = PasswordResetConfirmSerializer

    @extend_schema(
        tags=["Authentication"],
        summary="Confirm password reset",
        request=PasswordResetConfirmSerializer,
        responses={200: DetailSerializer},
    )
    def post(self, request: Request) -> Response:
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            reset_password_confirm(
                request=request,
                uidb64=data["uid"],
                token=data["token"],
                new_password=data["new_password"],
            )
        except DjangoValidationError as exc:
            return _django_validation_to_response(exc)
        return Response({"detail": "Password has been reset successfully."})


class EmailVerifyView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    serializer_class = EmailVerifySerializer

    @extend_schema(
        tags=["Authentication"],
        summary="Verify email",
        request=EmailVerifySerializer,
        responses={
            200: DetailSerializer,
            400: AuthErrorSerializer,
            409: AuthErrorSerializer,
        },
    )
    def post(self, request: Request) -> Response:
        serializer = EmailVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = verify_email_key(
            request=request,
            key=serializer.validated_data["key"],
        )
        if not result.ok:
            status_code = status.HTTP_400_BAD_REQUEST
            if result.code == "already_verified":
                status_code = status.HTTP_409_CONFLICT
            return Response(
                {"detail": result.error, "code": result.code},
                status=status_code,
            )
        return Response({"detail": "Email verified successfully."})
