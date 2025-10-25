// Configurações para GitHub Pages
const AppConfig = {
    // Configuração de base URL para GitHub Pages
    baseUrl: window.location.hostname.includes('github.io') 
        ? '/' + window.location.pathname.split('/')[1] + '/'
        : '/',
    
    // Configuração de caminhos
    paths: {
        assets: 'assets/',
        css: 'css/',
        js: 'js/',
        pages: ''
    },
    
    // Configuração do sistema
    features: {
        multiDeviceSync: true,
        offlineSupport: true,
        serviceWorker: false
    },
    
    // Inicialização
    init() {
        this.setBasePaths();
        this.setupErrorHandling();
        this.checkEnvironment();
    },
    
    // Configura caminhos base
    setBasePaths() {
        if (window.location.hostname.includes('github.io')) {
            const pathSegments = window.location.pathname.split('/').filter(segment => segment);
            if (pathSegments.length > 1) {
                // Está em um repositório do GitHub Pages
                const repoName = pathSegments[1];
                this.baseUrl = '/' + repoName + '/';
            }
        }
    },
    
    // Configura tratamento de erros
    setupErrorHandling() {
        window.addEventListener('error', (e) => {
            console.error('Erro global:', e.error);
            this.showErrorToast('Ocorreu um erro inesperado');
        });
        
        window.addEventListener('unhandledrejection', (e) => {
            console.error('Promise rejeitada:', e.reason);
            this.showErrorToast('Erro na operação');
        });
    },
    
    // Verifica ambiente
    checkEnvironment() {
        if (window.location.protocol === 'file:') {
            console.warn('Executando em ambiente local (file://)');
        }
        
        if (!window.localStorage) {
            this.showErrorToast('Seu navegador não suporta localStorage');
        }
    },
    
    // Utilitário para mostrar erros
    showErrorToast(message) {
        const toast = document.createElement('div');
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: var(--dbz-red);
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            z-index: 10000;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        `;
        document.body.appendChild(toast);
        
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 5000);
    },
    
    // Utilitário para construir URLs
    buildUrl(path) {
        return this.baseUrl + path;
    }
};

// Inicializa configurações
AppConfig.init();