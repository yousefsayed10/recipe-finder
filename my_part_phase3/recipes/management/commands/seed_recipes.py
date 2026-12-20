from django.core.management.base import BaseCommand

from recipes.models import Ingredient, Recipe

STARTERS = [
    ("Creamy Chicken Pasta", "main", "chicken-pasta.jpg",
     [("Penne pasta", "250 g"), ("Chicken breast", "300 g"), ("Heavy cream", "1 cup")],
     "Boil penne pasta until al dente. Sear seasoned chicken strips, stir in cream and parmesan, toss with pasta, and serve hot."),
    ("Fluffy Pancakes", "dessert", "pancakes.jpg",
     [("All-purpose flour", "1.5 cups"), ("Milk", "1 cup"), ("Egg", "1 large"), ("Fresh berries", "0.5 cup")],
     "Whisk flour, milk, egg, baking powder, and melted butter into a batter. Cook on a lightly greased skillet until golden and top with berries."),
    ("Greek Salad", "appetizer", "greek-salad.jpg",
     [("Cucumber", "1 medium"), ("Cherry tomatoes", "1.5 cups"), ("Feta cheese", "120 g")],
     "Dice cucumber and halve cherry tomatoes. Combine with feta cheese, drizzle with olive oil and oregano, and toss gently."),
    ("Chocolate Cake", "dessert", "chocolate-cake.jpg",
     [("Cocoa powder", "0.75 cup"), ("Sugar", "1 cup"), ("Flour", "1.5 cups")],
     "Combine dry and wet ingredients until smooth. Pour into a greased cake pan and bake at 180°C until a toothpick comes out clean."),
    ("Classic Beef Burger", "main", "burger.jpg",
     [("Ground beef", "250 g"), ("Burger buns", "2"), ("Cheddar cheese", "2 slices")],
     "Shape beef into patties, season with salt and pepper, sear on a hot skillet, top with cheddar, and serve on toasted buns."),
    ("Crispy Fries", "appetizer", "fries.jpg",
     [("Potatoes", "4 medium"), ("Vegetable oil", "2 cups"), ("Salt", "1 tsp")],
     "Cut potatoes into even batons, soak and pat dry, fry until golden and crisp, then season immediately with salt."),
    ("Crispy Fried Chicken", "main", "fried chicken.jpg",
     [("Chicken pieces", "4"), ("Flour", "1 cup"), ("Spices", "1 tbsp")],
     "Coat seasoned chicken pieces in spiced flour and fry until crisp and cooked through."),
    ("Berry Cheesecake", "dessert", "cheesecake.jpg",
     [("Cream cheese", "300 g"), ("Biscuit crust", "1 base"), ("Berry sauce", "0.5 cup")],
     "Smooth cream cheese over a chilled biscuit crust, chill until set, and top with berry sauce."),
]


class Command(BaseCommand):
    help = "Load the 8 starter recipes from Phase 2 (safe to run twice)."

    def handle(self, *args, **options):
        created = 0
        for name, course, image, ingredients, description in STARTERS:
            recipe, was_created = Recipe.objects.get_or_create(
                name__iexact=name,
                defaults={"name": name, "course": course, "image": image, "description": description},
            )
            if was_created:
                created += 1
                Ingredient.objects.bulk_create(
                    [Ingredient(recipe=recipe, name=n, quantity=q) for n, q in ingredients]
                )
        self.stdout.write(self.style.SUCCESS(f"{created} recipe(s) added."))
