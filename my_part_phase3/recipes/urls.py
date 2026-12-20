# Merge these paths into the team's recipes/urls.py (keep the names).
from django.urls import path

from . import views

urlpatterns = [
    path("recipes/", views.recipe_list, name="recipe_list"),
    path("manage/recipes/new/", views.recipe_save, name="recipe_create"),
    path("manage/recipes/<int:pk>/edit/", views.recipe_save, name="recipe_edit"),
    path("manage/recipes/check-name/", views.recipe_name_taken, name="recipe_name_taken"),
    # teammates' paths: recipe_details, toggle_favorite, favorites_list, remove_favorite,
    # admin_recipe_list (manage/recipes/), recipe delete...
]
