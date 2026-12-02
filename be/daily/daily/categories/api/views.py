from django.db.models import Q
from drf_spectacular.utils import extend_schema
from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated

from daily.categories.api.serializers import CategorySerializer
from daily.categories.models import Category


class CategoryListView(ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = CategorySerializer

    @extend_schema(tags=["Categories"], summary="List categories")
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        user = self.request.user
        return Category.objects.filter(is_active=True).filter(
            Q(is_system=True) | Q(user=user),
        )
