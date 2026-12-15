
from django import forms
from django.contrib.auth.forms import UserCreationForm, AuthenticationForm
from django.core.validators import MinLengthValidator, RegexValidator
from .models import User

class SignUpForm(UserCreationForm):
    username = forms.CharField(
        max_length=20,
        validators=[
            MinLengthValidator(3, message="Username must be at least 3 characters."),
            RegexValidator(
                regex=r'^[a-zA-Z0-9_]+$',
                message="Username may contain only letters, digits, and underscores.",
            ),
        ],
        widget=forms.TextInput(attrs={
            'placeholder': 'Choose a username',
            'minlength': '3',
            'maxlength': '20',
            'pattern': '^[a-zA-Z0-9_]+$',
            'title': '3 to 20 characters: letters, digits, and underscores only.',
            'id': 'username',
        }),
    )

    email = forms.EmailField(
        required=True,
        widget=forms.EmailInput(attrs={
            'placeholder': 'Enter your email',
            'id': 'email',
        }),
    )

    role = forms.ChoiceField(
        choices=User.Role.choices,
        widget=forms.Select(attrs={'id': 'role'}),
    )

    class Meta:
        model = User
        fields = ('username', 'email', 'role')

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['password1'].widget.attrs.update({
            'placeholder': 'Create a password',
            'minlength': '8',
            'pattern': '(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,}',
            'title': 'At least 8 characters with uppercase, lowercase, and a number.',
            'id': 'password',
        })
        self.fields['password2'].widget.attrs.update({
            'placeholder': 'Re-enter your password',
            'minlength': '8',
            'id': 'confirmPassword',
        })

    def clean_username(self):
        username = self.cleaned_data['username'].strip()
        if User.objects.filter(username__iexact=username).exists():
            raise forms.ValidationError("This username is already taken.")
        return username

    def clean_email(self):
        email = self.cleaned_data['email'].strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise forms.ValidationError("This email is already registered.")
        return email

    def save(self, commit=True):
        user = super().save(commit=False)
        user.email = self.cleaned_data['email']
        user.role = self.cleaned_data['role']
        user.is_staff = False
        user.is_superuser = False
        if commit:
            user.save()
        return user

class LoginForm(AuthenticationForm):
    username = forms.CharField(
        widget=forms.TextInput(attrs={
            'placeholder': 'Enter your username',
            'id': 'loginUsername',
        })
    )
    password = forms.CharField(
        widget=forms.PasswordInput(attrs={
            'placeholder': 'Enter your password',
            'id': 'loginPassword',
        })
    )
