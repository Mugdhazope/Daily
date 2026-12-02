from __future__ import annotations

from typing import Any

from django.http import HttpRequest

from daily.audit.models import AuditEvent
from daily.users.models import User


def record_audit_event(
    *,
    target_user: User,
    action: str,
    entity_type: str,
    entity_id: str | int,
    actor_user: User | None = None,
    request: HttpRequest | None = None,
    metadata: dict[str, Any] | None = None,
) -> AuditEvent:
    request_id = ""
    if request is not None:
        request_id = (
            request.headers.get("X-Request-ID")
            or request.META.get("HTTP_X_REQUEST_ID")
            or ""
        )[:64]
    # Never store secrets or full payloads.
    safe_metadata = dict(metadata or {})
    for key in list(safe_metadata):
        if "password" in key.lower() or "secret" in key.lower() or "token" in key.lower():
            safe_metadata.pop(key)
    return AuditEvent.objects.create(
        actor_user=actor_user or target_user,
        target_user=target_user,
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id),
        request_id=request_id,
        metadata=safe_metadata,
    )
