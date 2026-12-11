const signupForm = document.getElementById('signup-form');
const loginForm = document.getElementById('login-form');
const toggleBtn = document.getElementById('toggle-form-btn');
const formSubtitle = document.getElementById('form-subtitle');
const messageBox = document.getElementById('message-box');

let isLoginMode = false;

toggleBtn.addEventListener('click', () => {
    isLoginMode = !isLoginMode;
    messageBox.className = 'message hidden';
    
    if (isLoginMode) {
        signupForm.classList.add('hidden');
        loginForm.classList.remove('hidden');
        formSubtitle.textContent = 'Access your secure vault.';
        toggleBtn.textContent = 'Need a vault? Sign Up';
    } else {
        loginForm.classList.add('hidden');
        signupForm.classList.remove('hidden');
        formSubtitle.textContent = 'Create your secure vault.';
        toggleBtn.textContent = 'Already have an account? Log In';
    }
});

function showMessage(msg, type) {
    messageBox.textContent = msg;
    messageBox.className = `message ${type}`;
}

signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const btn = document.getElementById('signup-btn');
    
    btn.textContent = 'Encrypting...';
    btn.disabled = true;

    try {
        const response = await fetch('http://127.0.0.1:5001/api/auth/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await response.json();
        if (response.ok) {
            showMessage(data.message, 'success');
            signupForm.reset();
            setTimeout(() => toggleBtn.click(), 1500); 
        } else {
            showMessage(data.message, 'error');
        }
    } catch (error) {
        showMessage('Cannot connect to server.', 'error');
    } finally {
        btn.textContent = 'Initialize Vault';
        btn.disabled = false;
    }
});

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const btn = document.getElementById('login-btn');
    
    btn.textContent = 'Authenticating...';
    btn.disabled = true;

    try {
        const response = await fetch('http://127.0.0.1:5001/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await response.json();
        if (response.ok) {
            showMessage('Access Granted!', 'success');
            localStorage.setItem('vault_token', data.token);
            setTimeout(() => { window.location.href = 'dashboard.html'; }, 1000);
        } else {
            showMessage(data.message, 'error');
        }
    } catch (error) {
        showMessage('Cannot connect to server.', 'error');
    } finally {
        btn.textContent = 'Access Vault';
        btn.disabled = false;
    }
});