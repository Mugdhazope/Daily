"""drf-spectacular auth scheme overrides for Daily session + CSRF APIs."""

from drf_spectacular.extensions import OpenApiAuthenticationExtension


class SessionAuthenticationScheme(OpenApiAuthenticationExtension):
    """
    Map DRF SessionAuthentication to a CSRF header scheme only.

    Swagger UI on the same origin already sends the session cookie set by login.
    Exposing a pasteable ``sessionid`` cookie scheme causes users to paste DRF
    tokens and send duplicate CSRF headers.
    """

    target_class = "rest_framework.authentication.SessionAuthentication"
    name = "csrfHeader"
    priority = -1

    def get_security_definition(self, auto_schema):
        return {
            "type": "apiKey",
            "in": "header",
            "name": "X-CSRFToken",
            "description": (
                "Paste csrfToken from GET /api/v1/auth/csrf/. "
                "Refresh after login. Do not paste a session id or DRF token here."
            ),
        }
