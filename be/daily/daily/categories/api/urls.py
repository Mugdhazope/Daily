from django.urls import path

from daily.categories.api.views import CategoryListView

app_name = "categories"

urlpatterns = [
    path("", CategoryListView.as_view(), name="list"),
]
