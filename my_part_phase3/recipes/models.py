from django.conf import settings
from django.core.validators import MinLengthValidator
from django.db import models
from django.db.models.functions import Lower


class Recipe(models.Model):
    class Course(models.TextChoices):
        APPETIZER = "appetizer", "Appetizer"
        MAIN = "main", "Main Course"
        DESSERT = "dessert", "Dessert"

    DEFAULT_IMAGES = {
        "appetizer": "greek-salad.jpg",
        "main": "chicken-pasta.jpg",
        "dessert": "chocolate-cake.jpg",
    }

    name = models.CharField(max_length=60, validators=[MinLengthValidator(3)])
    course = models.CharField(max_length=20, choices=Course.choices)
    description = models.TextField(max_length=2000, validators=[MinLengthValidator(20)])
    image = models.CharField(max_length=100, blank=True)  # file name inside static/images/
    # SET_NULL: a recipe must survive if the admin who created it is deleted.
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="recipes",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                Lower("name"),
                name="unique_recipe_name_ci",
                violation_error_message="A recipe with this name already exists.",
            )
        ]

    def __str__(self):
        return self.name

    @property
    def image_file(self):
        return self.image or self.DEFAULT_IMAGES.get(self.course, "")


class Ingredient(models.Model):
    # CASCADE: ingredients have no meaning without their recipe.
    recipe = models.ForeignKey(Recipe, on_delete=models.CASCADE, related_name="ingredients")
    name = models.CharField(max_length=40, validators=[MinLengthValidator(2)])
    quantity = models.CharField(max_length=30)

    class Meta:
        ordering = ["id"]
        constraints = [
            models.UniqueConstraint(
                Lower("name"),
                "recipe",
                name="unique_ingredient_per_recipe_ci",
                violation_error_message="Each ingredient can only appear once in a recipe.",
            )
        ]

    def __str__(self):
        return f"{self.name} ({self.quantity})"


# ---- Teammate's model (kept here so the app is complete) ----
class Favorite(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="favorites",
    )
    recipe = models.ForeignKey(
        Recipe,
        on_delete=models.CASCADE,
        related_name="favorited_by",
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "recipe"],
                name="unique_user_recipe_favorite",
            )
        ]

    def __str__(self):
        return f"{self.user.username} -> {self.recipe.name}"
