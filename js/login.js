document.addEventListener('DOMContentLoaded', () => {
    if (typeof redirectIfLoggedIn === 'function') {
        redirectIfLoggedIn();
        if (getSession()) {
            return;
        }
    }

    const form = document.getElementById('login-form');
    const usernameInput = document.getElementById('login-username');
    const passwordInput = document.getElementById('login-password');
    const errorMsg = document.getElementById('login-error');

    usernameInput.addEventListener('input', () => { errorMsg.textContent = ''; });
    passwordInput.addEventListener('input', () => { errorMsg.textContent = ''; });

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const enteredUsername = usernameInput.value.trim();
        const enteredPassword = passwordInput.value;

        if (enteredUsername === '' || enteredPassword === '') {
            errorMsg.textContent = 'Invalid username or password';
            return;
        }

        const users = AppStorage.getAll('users');
        const matchedUser = users.find(
            u => String(u.username || '').toLowerCase() === enteredUsername.toLowerCase() &&
                 u.password === enteredPassword
        );

        if (!matchedUser) {
            errorMsg.textContent = 'Invalid username or password';
            return;
        }

        setSession(matchedUser);
        window.location.href = getHomePage(matchedUser.role);
    });
});
