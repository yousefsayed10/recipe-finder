(function () {
    "use strict";

    var COURSE_TAG = {
        "Appetizer": "tag-appetizer",
        "Main Course": "tag-main",
        "Dessert": "tag-dessert"
    };
    var COURSE_ICON = {
        "Appetizer": "🥗",
        "Main Course": "🍝",
        "Dessert": "🍰"
    };
    var NAME_IMAGE_MAP = {
        "creamy chicken pasta": "chicken-pasta.jpg",
        "chicken pasta": "chicken-pasta.jpg",
        "fluffy pancakes": "pancakes.jpg",
        "pancakes": "pancakes.jpg",
        "greek salad": "greek-salad.jpg",
        "chocolate cake": "chocolate-cake.jpg",
        "classic beef burger": "burger.jpg",
        "beef burger": "burger.jpg",
        "burger": "burger.jpg",
        "crispy fries": "fries.jpg",
        "fries": "fries.jpg",
        "crispy fried chicken": "fried chicken.jpg",
        "fried chicken": "fried chicken.jpg",
        "berry cheesecake": "cheesecake.jpg",
        "cheesecake": "cheesecake.jpg",
        "pasta": "pasta.jpg",
        "pizza": "pizza.jpg",
        "salad": "salad.jpg",
        "steak": "steak.jpg"
    };
    var COURSE_DEFAULT_IMAGE = {
        "Appetizer": "greek-salad.jpg",
        "Main Course": "chicken-pasta.jpg",
        "Dessert": "chocolate-cake.jpg"
    };

    var content = document.getElementById("pageContent");
    var grid = document.getElementById("favoritesGrid");
    var emptyBox = document.getElementById("emptyBox");
    var favCount = document.getElementById("favCount");
    var favStatus = document.getElementById("favStatus");

    function getAuth() {
        var a = window.AppAuth || window.Auth;
        if (a && typeof a.getSession === "function") { return a; }
        if (typeof window.getSession === "function") {
            return { getSession: window.getSession, requireRole: window.requireRole };
        }
        return null;
    }

    function guardPasses() {
        var auth = getAuth();
        if (!auth) {
            console.warn("auth.js not found: page guard skipped (testing only).");
            return true;
        }
        if (typeof auth.requireRole === "function") {
            return auth.requireRole("user") !== false;
        }
        return true;
    }

    function currentUserId() {
        var auth = getAuth();
        if (!auth) { return null; }
        var session = auth.getSession();
        return session && session.id != null ? Number(session.id) : null;
    }

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) { node.className = className; }
        if (text !== undefined) { node.textContent = text; }
        return node;
    }

    function resolveImageFile(recipe) {
        if (recipe && recipe.image && String(recipe.image).trim()) {
            return String(recipe.image).trim();
        }
        var key = String(recipe && recipe.name || "").trim().toLowerCase();
        if (key && NAME_IMAGE_MAP[key]) {
            return NAME_IMAGE_MAP[key];
        }
        if (recipe && recipe.course && COURSE_DEFAULT_IMAGE[recipe.course]) {
            return COURSE_DEFAULT_IMAGE[recipe.course];
        }
        return "";
    }

    function buildCardMedia(recipe) {
        var fallback = el("span", "card-placeholder", COURSE_ICON[recipe.course] || "🍽️");
        var file = resolveImageFile(recipe);
        if (!file) {
            return fallback;
        }
        var path = file.indexOf("images/") === 0 ? file : "images/" + file;
        var img = document.createElement("img");
        img.src = encodeURI(path);
        img.alt = String(recipe.name || "Recipe");
        img.style.width = "100%";
        img.style.height = "100%";
        img.style.objectFit = "cover";
        img.style.display = "block";
        img.addEventListener("error", function () {
            if (img.parentNode) {
                img.replaceWith(fallback);
            }
        });
        return img;
    }

    function buildCard(recipe, favorite) {
        var detailsUrl = "recipe-details.html?id=" + encodeURIComponent(recipe.id);

        var card = el("article", "recipe-card");

        var imageLink = el("a", "card-image");
        imageLink.href = detailsUrl;
        imageLink.tabIndex = -1;
        imageLink.setAttribute("aria-hidden", "true");
        imageLink.appendChild(buildCardMedia(recipe));
        card.appendChild(imageLink);

        var body = el("div", "card-content");
        body.appendChild(el("span", "tag " + (COURSE_TAG[recipe.course] || ""), recipe.course));
        body.appendChild(el("h3", "", recipe.name));
        body.appendChild(el("p", "card-id", "Recipe ID: " + recipe.id));

        var actions = el("div", "card-actions");
        var view = el("a", "card-button", "View Recipe →");
        view.href = detailsUrl;

        var removeBtn = el("button", "btn-fav is-saved", "Remove");
        removeBtn.type = "button";
        removeBtn.dataset.id = favorite.id;
        removeBtn.setAttribute("aria-label", "Remove " + recipe.name + " from favorites");

        actions.append(view, removeBtn);
        body.appendChild(actions);
        card.appendChild(body);
        return card;
    }

    function render() {
        var userId = currentUserId();
        var count = 0;
        var fragment = document.createDocumentFragment();

        var mine = AppStorage.find("favorites", function (f) {
            return Number(f.userId) === userId;
        });

        mine.forEach(function (favorite) {
            var recipe = AppStorage.getById("recipes", favorite.recipeId);
            if (!recipe) { return; }
            fragment.appendChild(buildCard(recipe, favorite));
            count++;
        });

        grid.replaceChildren(fragment);
        grid.hidden = count === 0;
        emptyBox.hidden = count > 0;
        favCount.textContent = count + (count === 1 ? " Recipe Saved" : " Recipes Saved");
    }

    function removeFavorite(favoriteId) {
        var favorite = AppStorage.getById("favorites", favoriteId);

        if (!favorite || Number(favorite.userId) !== currentUserId()) { return; }

        AppStorage.remove("favorites", favorite.id);
        favStatus.textContent = "Removed from your favorites.";
        render();
    }

    function start() {
        if (!guardPasses()) { return; }
        content.hidden = false;
        render();

        grid.addEventListener("click", function (e) {
            var button = e.target.closest(".btn-fav");
            if (button) { removeFavorite(button.dataset.id); }
        });
    }

    start();
})();