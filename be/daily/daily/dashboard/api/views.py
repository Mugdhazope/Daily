from django.utils.dateparse import parse_date
from drf_spectacular.utils import OpenApiParameter
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from daily.dashboard.api.serializers import DashboardMonthSerializer
from daily.dashboard.api.serializers import DashboardTodaySerializer
from daily.dashboard.services import dashboard_month
from daily.dashboard.services import dashboard_today


class DashboardTodayView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = DashboardTodaySerializer

    @extend_schema(
        tags=["Dashboard"],
        summary="Today dashboard",
        description=(
            "Daily spend vs base allowance from current budget. "
            "carryover/boost/reserved are stubbed at 0.00 until Milestone 3."
        ),
        responses={200: DashboardTodaySerializer},
    )
    def get(self, request: Request) -> Response:
        return Response(dashboard_today(request.user))


class DashboardMonthView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = DashboardMonthSerializer

    @extend_schema(
        tags=["Dashboard"],
        summary="Month dashboard",
        parameters=[
            OpenApiParameter(
                "month",
                str,
                description="YYYY-MM (defaults to current month in user timezone)",
            ),
        ],
        responses={200: DashboardMonthSerializer},
    )
    def get(self, request: Request) -> Response:
        month = None
        raw = request.query_params.get("month")
        if raw:
            parsed = parse_date(raw if len(raw) > 7 else f"{raw}-01")
            month = parsed
        return Response(dashboard_month(request.user, month=month))
