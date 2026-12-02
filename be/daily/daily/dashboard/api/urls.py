from django.urls import path

from daily.dashboard.api.views import DashboardMonthView
from daily.dashboard.api.views import DashboardTodayView

app_name = "dashboard"

urlpatterns = [
    path("today/", DashboardTodayView.as_view(), name="today"),
    path("month/", DashboardMonthView.as_view(), name="month"),
]
