from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from daily.users.api.auth.serializers import UserPreferenceSerializer
from daily.users.api.auth.serializers import UserProfileSerializer
from daily.users.api.auth.serializers import ensure_preferences
from daily.users.api.auth.serializers import ensure_profile


class CurrentUserProfileView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = UserProfileSerializer

    @extend_schema(
        tags=["Users"],
        summary="Get current user profile",
        responses={200: UserProfileSerializer},
    )
    def get(self, request: Request) -> Response:
        profile = ensure_profile(request.user)
        return Response(UserProfileSerializer(profile).data)

    @extend_schema(
        tags=["Users"],
        summary="Update current user profile",
        request=UserProfileSerializer,
        responses={200: UserProfileSerializer},
    )
    def patch(self, request: Request) -> Response:
        profile = ensure_profile(request.user)
        serializer = UserProfileSerializer(
            profile,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        display_name = serializer.validated_data.get("display_name")
        if display_name is not None and request.user.name != display_name:
            request.user.name = display_name
            request.user.save(update_fields=["name"])
        return Response(serializer.data)


class CurrentUserPreferencesView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = UserPreferenceSerializer

    @extend_schema(
        tags=["Users"],
        summary="Get current user preferences",
        responses={200: UserPreferenceSerializer},
    )
    def get(self, request: Request) -> Response:
        prefs = ensure_preferences(request.user)
        return Response(UserPreferenceSerializer(prefs).data)

    @extend_schema(
        tags=["Users"],
        summary="Update current user preferences",
        request=UserPreferenceSerializer,
        responses={200: UserPreferenceSerializer},
    )
    def patch(self, request: Request) -> Response:
        prefs = ensure_preferences(request.user)
        serializer = UserPreferenceSerializer(
            prefs,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
