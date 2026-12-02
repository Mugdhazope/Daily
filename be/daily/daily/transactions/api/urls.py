from django.urls import path

from daily.transactions.api.views import TransactionCategoriseView
from daily.transactions.api.views import TransactionDetailView
from daily.transactions.api.views import TransactionExcludeView
from daily.transactions.api.views import TransactionListCreateView

app_name = "transactions"

urlpatterns = [
    path("", TransactionListCreateView.as_view(), name="list-create"),
    path("<int:pk>/", TransactionDetailView.as_view(), name="detail"),
    path("<int:pk>/categorise/", TransactionCategoriseView.as_view(), name="categorise"),
    path("<int:pk>/exclude/", TransactionExcludeView.as_view(), name="exclude"),
]
