from django.contrib import admin

from .models import Favorite, Ingredient, Recipe


class IngredientInline(admin.TabularInline):
    model = Ingredient
    extra = 0


@admin.register(Recipe)
class RecipeAdmin(admin.ModelAdmin):
    list_display = ("name", "course", "created_by", "created_at")
    search_fields = ("name",)
    inlines = [IngredientInline]


admin.site.register(Ingredient)
admin.site.register(Favorite)
