from __future__ import annotations

from typing import Any

from django.contrib.sessions.models import Session
from django.http import HttpRequest

from daily.users.models import SecurityEvent
from daily.users.models import User


def client_ip(request: HttpRequest | None) -> str | None:
    if request is None:
        return None
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR")


def client_user_agent(request: HttpRequest | None) -> str:
    if request is None:
        return ""
    return (request.META.get("HTTP_USER_AGENT") or "")[:512]


def record_security_event(
    *,
    event_type: str,
    user: User | None = None,
    request: HttpRequest | None = None,
    metadata: dict[str, Any] | None = None,
) -> SecurityEvent:
    return SecurityEvent.objects.create(
        user=user,
        event_type=event_type,
        ip_address=client_ip(request),
        user_agent=client_user_agent(request),
        metadata=metadata or {},
    )


def flush_other_sessions(user: User, current_session_key: str | None) -> int:
    """Delete all sessions belonging to ``user`` except the current one."""
    deleted = 0
    user_id = str(user.pk)
    for session in Session.objects.all().iterator():
        data = session.get_decoded()
        if str(data.get("_auth_user_id")) != user_id:
            continue
        if current_session_key and session.session_key == current_session_key:
            continue
        session.delete()
        deleted += 1
    return deleted
