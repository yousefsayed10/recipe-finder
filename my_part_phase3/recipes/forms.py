from django import forms
from django.core.exceptions import ValidationError

from .models import Ingredient, Recipe


class RecipeForm(forms.ModelForm):
    class Meta:
        model = Recipe
        fields = ["name", "course", "description"]  # created_by is set in the view
        labels = {"description": "Description / instructions"}
        widgets = {
            "name": forms.TextInput(attrs={
                "placeholder": "e.g. Creamy Chicken Pasta",
                "minlength": 3,
                "autocomplete": "off",
            }),
            "description": forms.Textarea(attrs={
                "rows": 8,
                "minlength": 20,
                "placeholder": "Describe the recipe and write step-by-step instructions (at least 20 characters).",
            }),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["course"].choices = [("", "Select a course")] + list(Recipe.Course.choices)

    def clean_name(self):
        name = self.cleaned_data["name"].strip()
        duplicates = Recipe.objects.filter(name__iexact=name)
        if self.instance.pk:
            duplicates = duplicates.exclude(pk=self.instance.pk)
        if duplicates.exists():
            raise ValidationError("A recipe with this name already exists.")
        return name


class IngredientForm(forms.ModelForm):
    class Meta:
        model = Ingredient
        fields = ["name", "quantity"]
        widgets = {
            "name": forms.TextInput(attrs={
                "class": "ingredient-name", "placeholder": "e.g. Penne pasta", "minlength": 2, "required": True,
            }),
            "quantity": forms.TextInput(attrs={
                "class": "ingredient-qty", "placeholder": "e.g. 250 g", "required": True,
            }),
        }


class BaseIngredientFormSet(forms.BaseInlineFormSet):
    def clean(self):
        super().clean()
        seen = set()
        active = 0
        for form in self.forms:
            data = getattr(form, "cleaned_data", None)
            if not data or data.get("DELETE") or not data.get("name"):
                continue
            key = data["name"].strip().casefold()
            if key in seen:
                form.add_error("name", "Duplicate ingredient: each ingredient can only appear once in a recipe.")
            seen.add(key)
            active += 1
        if active == 0:
            raise ValidationError("At least one ingredient is required.")


IngredientFormSet = forms.inlineformset_factory(
    Recipe,
    Ingredient,
    form=IngredientForm,
    formset=BaseIngredientFormSet,
    extra=0,
    min_num=1,
    validate_min=True,
    can_delete=True,
)


class RecipeSearchForm(forms.Form):
    recipe_name = forms.CharField(required=False, max_length=60, label="Recipe Name")
    ingredient = forms.CharField(required=False, max_length=40, label="Ingredient")
    course = forms.ChoiceField(
        required=False,
        label="Course",
        choices=[("", "All Courses")] + list(Recipe.Course.choices),
    )
