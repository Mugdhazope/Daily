from django.core.exceptions import ValidationError as DjangoValidationError
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from daily.budgets.api.serializers import BudgetCreateSerializer
from daily.budgets.api.serializers import BudgetUpdateSerializer
from daily.budgets.api.serializers import MonthlyBudgetSerializer
from daily.budgets.models import MonthlyBudget
from daily.budgets.services import create_budget
from daily.budgets.services import get_current_budget
from daily.budgets.services import update_budget


def _validation_response(exc: DjangoValidationError) -> Response:
    if hasattr(exc, "message_dict"):
        return Response(exc.message_dict, status=status.HTTP_400_BAD_REQUEST)
    return Response({"detail": list(exc.messages)}, status=status.HTTP_400_BAD_REQUEST)


class CurrentBudgetView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = MonthlyBudgetSerializer

    @extend_schema(
        tags=["Budgets"],
        summary="Get current month budget",
        responses={200: MonthlyBudgetSerializer},
    )
    def get(self, request: Request) -> Response:
        budget = get_current_budget(request.user)
        if budget is None:
            return Response(
                {"detail": "No budget for the current month."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(MonthlyBudgetSerializer(budget).data)


class BudgetCreateView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = BudgetCreateSerializer

    @extend_schema(
        tags=["Budgets"],
        summary="Create monthly budget",
        request=BudgetCreateSerializer,
        responses={201: MonthlyBudgetSerializer},
    )
    def post(self, request: Request) -> Response:
        serializer = BudgetCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            budget = create_budget(
                user=request.user,
                month=data.get("month"),
                planned_monthly_budget=data["planned_monthly_budget"],
                planned_income=data.get("planned_income", "0.00"),
                currency=data.get("currency") or None,
                daily_allocation=data.get("daily_allocation"),
                lifestyle_allocation=data.get("lifestyle_allocation"),
                fixed_allocation=data.get("fixed_allocation"),
                request=request,
            )
        except DjangoValidationError as exc:
            return _validation_response(exc)
        budget = MonthlyBudget.objects.prefetch_related("allocations").get(pk=budget.pk)
        return Response(
            MonthlyBudgetSerializer(budget).data,
            status=status.HTTP_201_CREATED,
        )


class BudgetDetailView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = BudgetUpdateSerializer

    def _owned(self, request: Request, pk: int) -> MonthlyBudget:
        return get_object_or_404(
            MonthlyBudget.objects.prefetch_related("allocations"),
            pk=pk,
            user=request.user,
        )

    @extend_schema(
        tags=["Budgets"],
        summary="Update monthly budget",
        request=BudgetUpdateSerializer,
        responses={200: MonthlyBudgetSerializer},
    )
    def patch(self, request: Request, pk: int) -> Response:
        budget = self._owned(request, pk)
        serializer = BudgetUpdateSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            budget = update_budget(
                budget=budget,
                actor=request.user,
                request=request,
                **data,
            )
        except DjangoValidationError as exc:
            return _validation_response(exc)
        budget = MonthlyBudget.objects.prefetch_related("allocations").get(pk=budget.pk)
        return Response(MonthlyBudgetSerializer(budget).data)
