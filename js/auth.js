

const SESSION_KEY = "recipeFinder_session";

const pages = {
    home: "index.html",
    login: "login.html",
    signup: "signup.html",
    browse: "recipes.html",
    favorites: "favorites.html",
    dashboard: "admin-recipes.html",
    addRecipe: "add-edit-recipe.html"
};


function setSession(user) {
    const session = {
        id: user.id,
        username: user.username,
        role: user.role
    };

    sessionStorage.setItem(
        SESSION_KEY, JSON.stringify(session)
    );
}

function getSession() {
    try {
        return JSON.parse(
            sessionStorage.getItem(SESSION_KEY)
        );
    } catch (error) {
        return null;
    }
}


function clearSession() {
    sessionStorage.removeItem(SESSION_KEY);
}


function getHomePage(role) {
    if (role === "admin") {
        return pages.dashboard;
    }

    return pages.browse;
}

// Check login
function requireLogin() {
    if (!getSession()) {
        window.location.replace(pages.login);
        return false;
    }

    return true;
}


function requireRole(role) {
    if (!requireLogin()) {
        return false;
    }

    const user = getSession();

    if (user.role !== role) {
        window.location.replace(
            getHomePage(user.role)
        );
        return false;
    }

    return true;
}


function redirectIfLoggedIn() {
    const user = getSession();

    if (user) {
        window.location.replace(
            getHomePage(user.role)
        );
    }
}


function logout() {
    clearSession();
    window.location.replace(pages.login);
}
