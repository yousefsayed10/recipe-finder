from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.http import require_GET

from accounts.decorators import role_required

from .forms import IngredientFormSet, RecipeForm, RecipeSearchForm
from .models import Favorite, Recipe


# ---------- Page 4: Browse & search (user only) ----------
@login_required
@role_required("user")
def recipe_list(request):
    form = RecipeSearchForm(request.GET or None)
    recipes = Recipe.objects.prefetch_related("ingredients")

    if form.is_bound and not form.is_valid():
        recipes = recipes.none()  # tampered/invalid filters: show the errors, no results
    elif form.is_bound:
        data = form.cleaned_data
        if data["recipe_name"]:
            recipes = recipes.filter(name__icontains=data["recipe_name"])
        if data["ingredient"]:
            recipes = recipes.filter(ingredients__name__icontains=data["ingredient"])
        if data["course"]:
            recipes = recipes.filter(course=data["course"])

    recipes = list(recipes.distinct().order_by("name"))
    saved_ids = set(
        Favorite.objects.filter(user=request.user).values_list("recipe_id", flat=True)
    )
    return render(request, "recipes/recipe_list.html", {
        "form": form,
        "recipes": recipes,
        "total": Recipe.objects.count(),
        "saved_ids": saved_ids,
    })


# ---------- Page 8: Add / Edit recipe (admin only) ----------
@login_required
@role_required("admin")
def recipe_save(request, pk=None):
    recipe = get_object_or_404(Recipe, pk=pk) if pk is not None else None
    is_post = request.method == "POST"

    form = RecipeForm(request.POST if is_post else None, instance=recipe)
    formset = IngredientFormSet(request.POST if is_post else None, instance=recipe)

    if is_post and form.is_valid() and formset.is_valid():
        try:
            with transaction.atomic():
                saved = form.save(commit=False)
                if recipe is None:
                    saved.created_by = request.user  # never taken from the form
                saved.save()
                formset.instance = saved
                formset.save()
        except IntegrityError:
            form.add_error("name", "A recipe with this name already exists.")
        else:
            messages.success(request, "Recipe saved successfully.")
            return redirect("admin_recipe_list")

    return render(request, "recipes/recipe_form.html", {
        "form": form,
        "formset": formset,
        "recipe": recipe,
    })


# ---------- Live name check used by the form's JavaScript ----------
@require_GET
def recipe_name_taken(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "login required"}, status=401)
    name = request.GET.get("name", "").strip()[:60]
    exclude = request.GET.get("exclude", "")
    taken = Recipe.objects.filter(name__iexact=name) if name else Recipe.objects.none()
    if exclude.isdigit():
        taken = taken.exclude(pk=int(exclude))
    return JsonResponse({"taken": taken.exists()})
