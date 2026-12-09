document.addEventListener('DOMContentLoaded', () => {
    let currentUser = null;
    if (typeof getSession === 'function') {
        currentUser = getSession();
        if (!currentUser) {
            window.location.href = 'login.html';
            return;
        }
        if (currentUser.role !== 'user') {
            window.location.href = 'admin-recipes.html';
            return;
        }
    }

    const pageContent = document.getElementById('pageContent');
    const notFoundBox = document.getElementById('notFoundBox');
    const article = document.getElementById('recipeArticle');
    const courseTag = document.getElementById('recipeCourse');
    const nameText = document.getElementById('recipeName');
    const metaText = document.getElementById('recipeMeta');
    const descriptionText = document.getElementById('recipeDescription');
    const ingredientList = document.getElementById('ingredientList');
    const favoriteBtn = document.getElementById('favoriteBtn');
    const favStatus = document.getElementById('favStatus');

    const courseClasses = {
        'Appetizer': 'tag-appetizer',
        'Main Course': 'tag-main',
        'Dessert': 'tag-dessert'
    };

    const userId = currentUser ? Number(currentUser.id) : null;
    const params = new URLSearchParams(window.location.search);
    const recipe = window.AppStorage ? AppStorage.getById('recipes', params.get('id')) : null;

    pageContent.hidden = false;

    if (!recipe) {
        notFoundBox.hidden = false;
        return;
    }

    function getImageSrc(rec) {
        if (!rec || !rec.image) return '';
        const raw = String(rec.image).trim();
        if (!raw) return '';
        const path = raw.indexOf('images/') === 0 ? raw : 'images/' + raw;
        return encodeURI(path);
    }

    function renderRecipeImage(rec) {
        const src = getImageSrc(rec);
        if (!src) return;
        const headingBar = article.querySelector('.detail-heading-bar');
        if (!headingBar || headingBar.querySelector('.detail-photo')) return;

        const img = document.createElement('img');
        img.className = 'detail-photo';
        img.src = src;
        img.alt = String(rec.name || 'Recipe');
        img.style.maxWidth = '240px';
        img.style.borderRadius = '12px';
        img.style.objectFit = 'cover';
        img.addEventListener('error', () => img.remove());
        headingBar.insertBefore(img, headingBar.firstChild);
    }

    function getMyFavorites() {
        return AppStorage.find('favorites', f =>
            Number(f.userId) === userId && Number(f.recipeId) === Number(recipe.id)
        );
    }

    function updateFavoriteButton() {
        const saved = getMyFavorites().length > 0;
        favoriteBtn.textContent = saved ? 'Remove from Favorites' : '♥ Add to Favorites';
        favoriteBtn.className = saved ? 'btn btn-outline' : 'btn btn-orange';
    }

    function toggleFavorite() {
        if (!AppStorage.getById('recipes', recipe.id)) {
            article.hidden = true;
            notFoundBox.hidden = false;
            return;
        }

        const existing = getMyFavorites();
        if (existing.length > 0) {
            existing.forEach(f => AppStorage.remove('favorites', f.id));
            favStatus.textContent = 'Removed from your favorites.';
        } else {
            AppStorage.insert('favorites', { userId: userId, recipeId: recipe.id });
            favStatus.textContent = 'Added to your favorites.';
        }
        updateFavoriteButton();
    }

    renderRecipeImage(recipe);

    courseTag.textContent = recipe.course || 'Recipe';
    courseTag.className = 'tag ' + (courseClasses[recipe.course] || '');
    nameText.textContent = recipe.name || 'Untitled Recipe';
    metaText.textContent = 'Recipe ID: ' + recipe.id + (recipe.course ? ' • Course: ' + recipe.course : '');
    descriptionText.textContent = recipe.description || recipe.instructions || '';

    ingredientList.textContent = '';
    const ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
    ingredients.forEach(item => {
        const li = document.createElement('li');
        if (typeof item === 'string') {
            li.textContent = item;
        } else if (item && typeof item === 'object') {
            const name = document.createElement('span');
            const quantity = document.createElement('strong');
            name.textContent = item.name || '';
            quantity.textContent = item.quantity || '';
            li.append(name, ' ', quantity);
        }
        ingredientList.appendChild(li);
    });

    article.hidden = false;

    if (userId === null) {
        favoriteBtn.hidden = true;
    } else {
        updateFavoriteButton();
        favoriteBtn.addEventListener('click', toggleFavorite);
    }
});