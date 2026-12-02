from django.urls import include
from django.urls import path

from daily.users.api.views import CurrentUserPreferencesView
from daily.users.api.views import CurrentUserProfileView

app_name = "api"

urlpatterns = [
    path("auth/", include("daily.users.api.auth.urls")),
    path("users/me/", CurrentUserProfileView.as_view(), name="users-me"),
    path(
        "users/preferences/",
        CurrentUserPreferencesView.as_view(),
        name="users-preferences",
    ),
    path("categories/", include("daily.categories.api.urls")),
    path("transactions/", include("daily.transactions.api.urls")),
    path("budgets/", include("daily.budgets.api.urls")),
    path("dashboard/", include("daily.dashboard.api.urls")),
]
