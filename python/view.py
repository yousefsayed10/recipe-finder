from django.contrib import messages
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.http import require_POST

from .helpers import role_required  # or from accounts.helpers import role_required
from .models import Favorite, Recipe


@role_required("user")
def recipe_details(request, pk):
    recipe = get_object_or_404(Recipe.objects.prefetch_related("ingredients"), pk=pk)
    is_favorited = Favorite.objects.filter(user=request.user, recipe=recipe).exists()

    return render(request, "recipes/recipe_details.html", {
        "recipe": recipe,
        "ingredients": recipe.ingredients.all(),
        "is_favorited": is_favorited,
    })


@role_required("user")
@require_POST
def toggle_favorite(request, pk):
    recipe = get_object_or_404(Recipe, pk=pk)
    favorite_qs = Favorite.objects.filter(user=request.user, recipe=recipe)

    if favorite_qs.exists():
        favorite_qs.delete()
        messages.info(request, f'Removed "{recipe.name}" from your favorites.')
    else:
        Favorite.objects.get_or_create(user=request.user, recipe=recipe)
        messages.success(request, f'Added "{recipe.name}" to your favorites.')

    return redirect("recipe_details", pk=recipe.pk)


@role_required("user")
def favorites_list(request):
    favorites = (
        Favorite.objects.filter(user=request.user)
        .select_related("recipe")
        .order_by("-id")
    )
    return render(request, "recipes/favorites.html", {"favorites": favorites})


@role_required("user")
@require_POST
def remove_favorite(request, pk):
    favorite = get_object_or_404(Favorite, pk=pk, user=request.user)
    recipe_name = favorite.recipe.name
    favorite.delete()
    messages.info(request, f'Removed "{recipe_name}" from your favorites.')
    return redirect("favorites_list")
