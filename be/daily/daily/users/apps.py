from django.apps import AppConfig
from django.utils.translation import gettext_lazy as _


class UsersConfig(AppConfig):
    name = "daily.users"
    verbose_name = _("Users")

    def ready(self):
        # Register OpenAPI auth scheme overrides.
        from daily.users.api import spectacular as _spectacular  # noqa: F401
