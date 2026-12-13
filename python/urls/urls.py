# for recipe details and favorite
path("recipes/<int:pk>/", views.recipe_details, name="recipe_details"),
path("recipes/<int:pk>/favorite/", views.toggle_favorite, name="toggle_favorite"),
path("favorites/", views.favorites_list, name="favorites_list"),
path("favorites/<int:pk>/remove/", views.remove_favorite, name="remove_favorite"),
# the rest of students will write their part down here!!!
