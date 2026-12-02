from django.urls import path

from daily.budgets.api.views import BudgetCreateView
from daily.budgets.api.views import BudgetDetailView
from daily.budgets.api.views import CurrentBudgetView

app_name = "budgets"

urlpatterns = [
    path("current/", CurrentBudgetView.as_view(), name="current"),
    path("", BudgetCreateView.as_view(), name="create"),
    path("<int:pk>/", BudgetDetailView.as_view(), name="detail"),
]
