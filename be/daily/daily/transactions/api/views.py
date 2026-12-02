from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils.dateparse import parse_date
from drf_spectacular.utils import OpenApiParameter
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from daily.transactions.api.serializers import CategoriseSerializer
from daily.transactions.api.serializers import TransactionCreateSerializer
from daily.transactions.api.serializers import TransactionSerializer
from daily.transactions.api.serializers import TransactionUpdateSerializer
from daily.transactions.models import Transaction
from daily.transactions.services.transactions import IdempotencyConflict
from daily.transactions.services.transactions import categorise_transaction
from daily.transactions.services.transactions import create_manual_transaction
from daily.transactions.services.transactions import exclude_transaction
from daily.transactions.services.transactions import update_transaction


def _validation_response(exc: DjangoValidationError) -> Response:
    if hasattr(exc, "message_dict"):
        return Response(exc.message_dict, status=status.HTTP_400_BAD_REQUEST)
    return Response({"detail": list(exc.messages)}, status=status.HTTP_400_BAD_REQUEST)


class TransactionListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get_queryset(self, request: Request):
        qs = Transaction.objects.filter(user=request.user).select_related("category")
        params = request.query_params
        if budget_group := params.get("budget_group"):
            qs = qs.filter(budget_group=budget_group)
        if source := params.get("source"):
            qs = qs.filter(source=source)
        if excluded := params.get("excluded"):
            if excluded.lower() in {"1", "true", "yes"}:
                qs = qs.filter(is_excluded=True)
            elif excluded.lower() in {"0", "false", "no"}:
                qs = qs.filter(is_excluded=False)
        if month := params.get("month"):
            # Accept YYYY-MM or YYYY-MM-DD
            parsed = parse_date(month if len(month) > 7 else f"{month}-01")
            if parsed:
                qs = qs.filter(
                    transaction_at__year=parsed.year,
                    transaction_at__month=parsed.month,
                )
        if search := params.get("q"):
            qs = qs.filter(
                Q(merchant__icontains=search)
                | Q(narration__icontains=search)
                | Q(notes__icontains=search),
            )
        return qs

    @extend_schema(
        tags=["Transactions"],
        summary="List transactions",
        parameters=[
            OpenApiParameter("month", str, description="YYYY-MM"),
            OpenApiParameter("budget_group", str),
            OpenApiParameter("source", str),
            OpenApiParameter("excluded", str),
            OpenApiParameter("q", str),
        ],
        responses={200: TransactionSerializer(many=True)},
    )
    def get(self, request: Request) -> Response:
        qs = self.get_queryset(request)
        return Response(TransactionSerializer(qs[:200], many=True).data)

    @extend_schema(
        tags=["Transactions"],
        summary="Create manual transaction",
        request=TransactionCreateSerializer,
        responses={201: TransactionSerializer},
    )
    def post(self, request: Request) -> Response:
        serializer = TransactionCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        idem_key = request.headers.get("Idempotency-Key") or request.headers.get(
            "X-Idempotency-Key",
        )
        try:
            tx, created = create_manual_transaction(
                user=request.user,
                request=request,
                idempotency_key=idem_key,
                idempotency_payload={**data, "amount": str(data["amount"])},
                **data,
            )
        except IdempotencyConflict as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_409_CONFLICT)
        except DjangoValidationError as exc:
            return _validation_response(exc)
        return Response(
            TransactionSerializer(tx).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class TransactionDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def _owned(self, request: Request, pk: int) -> Transaction:
        return get_object_or_404(
            Transaction.objects.select_related("category"),
            pk=pk,
            user=request.user,
        )

    @extend_schema(
        tags=["Transactions"],
        summary="Get transaction",
        responses={200: TransactionSerializer},
    )
    def get(self, request: Request, pk: int) -> Response:
        return Response(TransactionSerializer(self._owned(request, pk)).data)

    @extend_schema(
        tags=["Transactions"],
        summary="Update transaction",
        request=TransactionUpdateSerializer,
        responses={200: TransactionSerializer},
    )
    def patch(self, request: Request, pk: int) -> Response:
        tx = self._owned(request, pk)
        serializer = TransactionUpdateSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        try:
            tx = update_transaction(
                tx=tx,
                actor=request.user,
                request=request,
                **serializer.validated_data,
            )
        except DjangoValidationError as exc:
            return _validation_response(exc)
        return Response(TransactionSerializer(tx).data)


class TransactionCategoriseView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = CategoriseSerializer

    @extend_schema(
        tags=["Transactions"],
        summary="Categorise transaction",
        request=CategoriseSerializer,
        responses={200: TransactionSerializer},
    )
    def post(self, request: Request, pk: int) -> Response:
        tx = get_object_or_404(Transaction, pk=pk, user=request.user)
        serializer = CategoriseSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            tx = categorise_transaction(
                tx=tx,
                actor=request.user,
                category_id=data["category_id"],
                budget_group=data.get("budget_group"),
                reason=data.get("reason", ""),
                request=request,
            )
        except DjangoValidationError as exc:
            return _validation_response(exc)
        return Response(TransactionSerializer(tx).data)


class TransactionExcludeView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = TransactionSerializer

    @extend_schema(
        tags=["Transactions"],
        summary="Exclude transaction from totals",
        request=None,
        responses={200: TransactionSerializer},
    )
    def post(self, request: Request, pk: int) -> Response:
        tx = get_object_or_404(Transaction, pk=pk, user=request.user)
        tx = exclude_transaction(tx=tx, actor=request.user, request=request)
        return Response(TransactionSerializer(tx).data)
