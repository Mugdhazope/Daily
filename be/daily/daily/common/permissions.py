from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.views import APIView


class IsOwner(BasePermission):
    """Object-level permission: object.user must match request.user."""

    def has_object_permission(self, request: Request, view: APIView, obj) -> bool:
        owner = getattr(obj, "user", None)
        if owner is None and hasattr(obj, "monthly_budget"):
            owner = obj.monthly_budget.user
        return owner == request.user
