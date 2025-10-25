// Sistema de Autenticação com API Railway
document.addEventListener('DOMContentLoaded', function() {
    initializeAuthSystem();
    setupAuthForms();
});

function initializeAuthSystem() {
    checkAuthStatus();
    
    // Verificar conexão com a API
    checkAPIConnection();
}

async function checkAPIConnection() {
    try {
        const health = await window.apiClient.healthCheck();
        console.log('✅ API Conectada:', health);
    } catch (error) {
        console.error('❌ API Offline:', error);
        showGlobalMessage('⚠️ Servidor em manutenção. Algumas funcionalidades podem não estar disponíveis.', 'warning');
    }
}

function checkAuthStatus() {
    const token = localStorage.getItem('authToken');
    const userPanel = document.getElementById('userPanel');
    
    if (!userPanel) return;
    
    if (token) {
        try {
            // Decodificar token para obter informações do usuário
            const payload = JSON.parse(atob(token.split('.')[1]));
            const username = payload.username;
            
            userPanel.innerHTML = `
                <span>👋 Olá, ${username}</span>
                <button class="btn btn-outline" id="logoutBtn">
                    <i class="fas fa-sign-out-alt"></i> Sair
                </button>
            `;
            
            document.getElementById('logoutBtn').addEventListener('click', handleLogout);
            
        } catch (error) {
            // Token inválido
            handleLogout();
        }
    } else {
        userPanel.innerHTML = `
            <a href="login.html" class="btn btn-outline" id="loginBtn">
                <i class="fas fa-sign-in-alt"></i> Login
            </a>
            <a href="register.html" class="btn btn-primary" id="registerBtn">
                <i class="fas fa-user-plus"></i> Registrar
            </a>
        `;
    }
}

function setupAuthForms() {
    // Login Form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            await handleLogin();
        });
    }
    
    // Register Form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            await handleRegister();
        });

        // Validação em tempo real da confirmação de senha
        const confirmPassword = document.getElementById('regConfirmPassword');
        if (confirmPassword) {
            confirmPassword.addEventListener('input', validatePasswordMatch);
        }
    }
}

function validatePasswordMatch() {
    const password = document.getElementById('regPassword').value;
    const confirmPassword = this.value;
    const button = document.querySelector('#registerForm button[type="submit"]');
    
    if (confirmPassword && password !== confirmPassword) {
        this.style.borderColor = 'var(--dbz-red)';
        button.disabled = true;
    } else {
        this.style.borderColor = 'var(--dbz-ki)';
        button.disabled = false;
    }
}

async function handleLogin() {
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const button = document.querySelector('#loginForm button[type="submit"]');
    
    if (!username || !password) {
        showAuthError('Por favor, preencha todos os campos.');
        return;
    }
    
    try {
        // Mostrar loading
        button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Entrando...';
        button.disabled = true;
        
        const result = await window.apiClient.login({ username, password });
        
        window.apiClient.setToken(result.token);
        localStorage.setItem('loggedInUser', result.user.username);
        
        showAuthSuccess('Login bem-sucedido! Redirecionando...');
        
        // Redirecionar
        setTimeout(() => {
            const urlParams = new URLSearchParams(window.location.search);
            const redirect = urlParams.get('redirect') || 'index.html';
            window.location.href = redirect;
        }, 1500);
        
    } catch (error) {
        showAuthError(error.message);
        button.innerHTML = '<i class="fas fa-sign-in-alt"></i> Entrar';
        button.disabled = false;
    }
}

async function handleRegister() {
    const username = document.getElementById('regUsername').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;
    const button = document.querySelector('#registerForm button[type="submit"]');
    
    if (!username || !email || !password || !confirmPassword) {
        showAuthError('Por favor, preencha todos os campos.');
        return;
    }
    
    if (password !== confirmPassword) {
        showAuthError('As senhas não coincidem.');
        return;
    }
    
    if (password.length < 6) {
        showAuthError('A senha deve ter pelo menos 6 caracteres.');
        return;
    }
    
    if (!validateEmail(email)) {
        showAuthError('Por favor, insira um email válido.');
        return;
    }
    
    try {
        button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Registrando...';
        button.disabled = true;
        
        const result = await window.apiClient.register({ username, email, password });
        
        window.apiClient.setToken(result.token);
        localStorage.setItem('loggedInUser', result.user.username);
        
        showAuthSuccess('Registro bem-sucedido! Redirecionando...');
        
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1500);
        
    } catch (error) {
        showAuthError(error.message);
        button.innerHTML = '<i class="fas fa-user-plus"></i> Registrar';
        button.disabled = false;
    }
}

function handleLogout() {
    localStorage.removeItem('loggedInUser');
    window.apiClient.removeToken();
    
    showAuthSuccess('Logout realizado com sucesso!');
    
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1000);
}

function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function showAuthError(message) {
    showAuthMessage(message, 'error');
}

function showAuthSuccess(message) {
    showAuthMessage(message, 'success');
}

function showAuthMessage(message, type) {
    const existingMessages = document.querySelectorAll('.auth-message');
    existingMessages.forEach(msg => msg.remove());
    
    const messageElement = document.createElement('div');
    messageElement.className = `auth-message ${type}`;
    messageElement.innerHTML = `
        <i class="fas fa-${type === 'error' ? 'exclamation-triangle' : 'check-circle'}"></i>
        ${message}
    `;
    
    messageElement.style.cssText = `
        padding: 12px 16px;
        border-radius: 8px;
        margin: 1rem 0;
        text-align: center;
        font-weight: 500;
        background: ${type === 'error' ? 'rgba(244, 67, 54, 0.1)' : 'rgba(0, 255, 136, 0.1)'};
        color: ${type === 'error' ? 'var(--dbz-red)' : 'var(--dbz-ki)'};
        border: 1px solid ${type === 'error' ? 'var(--dbz-red)' : 'var(--dbz-ki)'};
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
    `;
    
    const forms = document.querySelectorAll('.auth-form');
    if (forms.length > 0) {
        forms[0].prepend(messageElement);
    } else {
        document.body.prepend(messageElement);
    }
    
    setTimeout(() => {
        if (messageElement.parentNode) {
            messageElement.parentNode.removeChild(messageElement);
        }
    }, 5000);
}

function showGlobalMessage(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `global-message ${type}`;
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 20px;
        border-radius: 8px;
        background: ${type === 'warning' ? 'var(--dbz-yellow)' : 
                     type === 'error' ? 'var(--dbz-red)' : 
                     type === 'success' ? 'var(--dbz-ki)' : 'var(--dbz-blue)'};
        color: white;
        z-index: 10000;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        font-weight: 500;
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    }, 5000);
}