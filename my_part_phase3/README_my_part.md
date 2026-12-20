# My part: Browse & Search (page 4) + Add/Edit Recipe (page 8)

## Where each file goes
| File | Goes to |
|---|---|
| recipes/models.py | merge with team models (Recipe, Ingredient + the Favorite model) |
| recipes/forms.py | recipes/forms.py |
| recipes/views.py | paste the 3 views into the team's recipes/views.py |
| recipes/urls.py | merge the 4 paths into the team's recipes/urls.py |
| recipes/admin.py, tests.py, management/ | recipes/ |
| templates/recipes/*.html | templates/recipes/ |
| static/js/recipe_form.js, static/css/forms-errors.css | static/ |

Run once, together: `python manage.py makemigrations accounts recipes`, `python manage.py migrate`, `python manage.py seed_recipes` (loads the 8 Phase 2 recipes), `python manage.py test recipes`.

## What my code expects from teammates (names must match)
- `accounts.decorators.role_required('user' / 'admin')`; settings: `AUTH_USER_MODEL = 'accounts.User'`, `LOGIN_URL = 'login'`.
- URL names: `admin_recipe_list`, `recipe_details`, `toggle_favorite`, `login`.
- `base.html` with blocks `title`, `extra_css`, `content`, `extra_js`.
- `toggle_favorite` receives a hidden `next` field: redirect to it only if `url_has_allowed_host_and_scheme(...)` passes.
- Phase 2 CSS in `static/css/`, images in `static/images/`.

## README assumptions / explanations
- All administrators share one catalogue and can edit any recipe; `created_by` is stored and set in the view (never in the form).
- `Ingredient.recipe` is CASCADE: ingredients are meaningless without their recipe. `Recipe.created_by` is SET_NULL: a recipe survives if its creator is deleted.
- Recipe names are unique case-insensitively (database constraint + form error + live check). An ingredient name appears once per recipe (case-insensitive).
- Course values stored as `appetizer`, `main`, `dessert`; limits: name 3-60, ingredient name 2-40, quantity max 30, description 20-2000 characters.
- Browse filters use GET and combine; an invalid filter value (edited URL) shows the error and no results. Ingredient search uses `.distinct()`.
- Image: if `Recipe.image` is empty, the course's default picture is shown. The form has no image field (as in Phase 2).
- The live name check (`/manage/recipes/check-name/`) only answers yes/no, needs a login, and skips the recipe being edited. The server checks again on save.
- Removing an ingredient row in the form ticks Django's DELETE flag; at least one ingredient must remain.
