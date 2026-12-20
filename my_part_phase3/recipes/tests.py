from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from .models import Favorite, Ingredient, Recipe

User = get_user_model()


def payload(name="Test Soup", course="main", ingredients=(("Water", "1 l"),), desc="Boil water and add everything slowly."):
    data = {
        "name": name, "course": course, "description": desc,
        "ingredients-TOTAL_FORMS": len(ingredients), "ingredients-INITIAL_FORMS": 0,
        "ingredients-MIN_NUM_FORMS": 1, "ingredients-MAX_NUM_FORMS": 1000,
    }
    for i, (n, q) in enumerate(ingredients):
        data[f"ingredients-{i}-name"] = n
        data[f"ingredients-{i}-quantity"] = q
    return data


class RecipeTestBase(TestCase):
    def setUp(self):
        self.admin = User.objects.create_user("boss", password="pw12345!x", role="admin")
        self.user = User.objects.create_user("sara", password="pw12345!x", role="user")
        self.pasta = Recipe.objects.create(name="Chicken Pasta", course="main", description="x" * 30)
        Ingredient.objects.create(recipe=self.pasta, name="Garlic", quantity="2 cloves")
        self.cake = Recipe.objects.create(name="Choco Cake", course="dessert", description="y" * 30)
        Ingredient.objects.create(recipe=self.cake, name="Cocoa", quantity="1 cup")


class BrowseTests(RecipeTestBase):
    def test_guest_redirected_and_admin_forbidden(self):
        self.assertEqual(self.client.get(reverse("recipe_list")).status_code, 302)
        self.client.force_login(self.admin)
        self.assertEqual(self.client.get(reverse("recipe_list")).status_code, 403)

    def test_filters_combine(self):
        self.client.force_login(self.user)
        r = self.client.get(reverse("recipe_list"), {"recipe_name": "pasta", "ingredient": "garl", "course": "main"})
        self.assertEqual([x.name for x in r.context["recipes"]], ["Chicken Pasta"])
        r = self.client.get(reverse("recipe_list"), {"ingredient": "garl", "course": "dessert"})
        self.assertEqual(r.context["recipes"], [])

    def test_no_duplicates_and_invalid_course(self):
        Ingredient.objects.create(recipe=self.pasta, name="Garlic powder", quantity="1 tsp")
        self.client.force_login(self.user)
        r = self.client.get(reverse("recipe_list"), {"ingredient": "garlic"})
        self.assertEqual(len(r.context["recipes"]), 1)
        r = self.client.get(reverse("recipe_list"), {"course": "hacked"})
        self.assertEqual(r.context["recipes"], [])
        self.assertContains(r, "errorlist")

    def test_saved_state_comes_from_database(self):
        Favorite.objects.create(user=self.user, recipe=self.pasta)
        self.client.force_login(self.user)
        r = self.client.get(reverse("recipe_list"))
        self.assertContains(r, "♥ Saved", count=1)


class SaveTests(RecipeTestBase):
    def test_only_admin(self):
        self.assertEqual(self.client.get(reverse("recipe_create")).status_code, 302)
        self.client.force_login(self.user)
        self.assertEqual(self.client.get(reverse("recipe_create")).status_code, 403)
        self.assertEqual(self.client.post(reverse("recipe_create"), payload()).status_code, 403)

    def test_create_sets_created_by_in_view(self):
        self.client.force_login(self.admin)
        data = payload(ingredients=(("Water", "1 l"), ("Salt", "1 tsp")))
        data["created_by"] = self.user.pk  # must be ignored
        r = self.client.post(reverse("recipe_create"), data)
        self.assertRedirects(r, reverse("admin_recipe_list"))
        recipe = Recipe.objects.get(name="Test Soup")
        self.assertEqual(recipe.created_by, self.admin)
        self.assertEqual(recipe.ingredients.count(), 2)

    def test_duplicate_name_case_insensitive(self):
        self.client.force_login(self.admin)
        r = self.client.post(reverse("recipe_create"), payload(name="chicken PASTA"))
        self.assertEqual(r.status_code, 200)
        self.assertContains(r, "already exists")
        self.assertEqual(Recipe.objects.count(), 2)

    def test_duplicate_ingredient_and_no_ingredient_and_blank(self):
        self.client.force_login(self.admin)
        r = self.client.post(reverse("recipe_create"), payload(ingredients=(("Salt", "1"), ("salt", "2"))))
        self.assertContains(r, "Duplicate ingredient")
        r = self.client.post(reverse("recipe_create"), payload(ingredients=(("   ", "1"),)))
        self.assertEqual(r.status_code, 200)
        self.assertEqual(Recipe.objects.count(), 2)
        r = self.client.post(reverse("recipe_create"), payload(desc="too short"))
        self.assertEqual(r.status_code, 200)
        self.assertEqual(Recipe.objects.count(), 2)

    def test_edit_prefills_and_updates_and_allows_own_name(self):
        self.client.force_login(self.admin)
        r = self.client.get(reverse("recipe_edit", args=[self.pasta.pk]))
        self.assertContains(r, 'value="Chicken Pasta"')
        self.assertContains(r, 'value="Garlic"')
        ing = self.pasta.ingredients.get()
        data = payload(name="Chicken Pasta", ingredients=(("Garlic", "3 cloves"), ("Cream", "1 cup")))
        data.update({"ingredients-INITIAL_FORMS": 1, "ingredients-0-id": ing.pk, "ingredients-0-recipe": self.pasta.pk})
        r = self.client.post(reverse("recipe_edit", args=[self.pasta.pk]), data)
        self.assertRedirects(r, reverse("admin_recipe_list"))
        self.assertEqual(sorted(i.quantity for i in self.pasta.ingredients.all()), ["1 cup", "3 cloves"])

    def test_edit_can_delete_ingredient(self):
        Ingredient.objects.create(recipe=self.pasta, name="Cream", quantity="1 cup")
        ids = list(self.pasta.ingredients.values_list("pk", flat=True))
        self.client.force_login(self.admin)
        data = payload(name="Chicken Pasta", ingredients=(("Garlic", "2"), ("Cream", "1")))
        data["ingredients-INITIAL_FORMS"] = 2
        for i, pk in enumerate(ids):
            data[f"ingredients-{i}-id"] = pk
            data[f"ingredients-{i}-recipe"] = self.pasta.pk
        data["ingredients-1-DELETE"] = "on"
        self.client.post(reverse("recipe_edit", args=[self.pasta.pk]), data)
        self.assertEqual(self.pasta.ingredients.count(), 1)

    def test_edit_missing_is_404(self):
        self.client.force_login(self.admin)
        self.assertEqual(self.client.get(reverse("recipe_edit", args=[9999])).status_code, 404)


class NameCheckTests(RecipeTestBase):
    def test_endpoint(self):
        url = reverse("recipe_name_taken")
        self.assertEqual(self.client.get(url, {"name": "x"}).status_code, 401)
        self.client.force_login(self.admin)
        self.assertEqual(self.client.get(url, {"name": "chicken pasta"}).json(), {"taken": True})
        self.assertEqual(self.client.get(url, {"name": "chicken pasta", "exclude": self.pasta.pk}).json(), {"taken": False})
        self.assertEqual(self.client.get(url, {"name": "Nope"}).json(), {"taken": False})
