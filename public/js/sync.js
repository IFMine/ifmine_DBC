// Sistema de Sincronização entre Dispositivos
class MultiDeviceAuth {
    constructor() {
        this.SYNC_KEY = 'ifmine_sync_data';
        this.SYNC_TIMEOUT = 30000; // 30 segundos
        this.setupSync();
    }

    setupSync() {
        // Verifica se há dados de sincronização
        this.checkSyncData();
        
        // Sincroniza a cada 30 segundos
        setInterval(() => this.syncData(), this.SYNC_TIMEOUT);
        
        // Sincroniza quando a página ganha foco
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                this.syncData();
            }
        });
    }

    // Gera um ID único para o dispositivo
    generateDeviceId() {
        let deviceId = localStorage.getItem('ifmine_device_id');
        if (!deviceId) {
            deviceId = 'device_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('ifmine_device_id', deviceId);
        }
        return deviceId;
    }

    // Sincroniza dados entre dispositivos
    syncData() {
        const currentUser = sessionStorage.getItem('loggedInUser');
        const deviceId = this.generateDeviceId();
        
        if (currentUser) {
            const syncData = {
                userId: currentUser,
                deviceId: deviceId,
                timestamp: Date.now(),
                users: JSON.parse(localStorage.getItem('users') || '[]'),
                purchases: JSON.parse(localStorage.getItem('ifmine_purchases') || '[]')
            };
            
            localStorage.setItem(this.SYNC_KEY, JSON.stringify(syncData));
        }
        
        this.checkRemoteSync();
    }

    // Verifica sincronização remota
    checkRemoteSync() {
        const syncData = localStorage.getItem(this.SYNC_KEY);
        if (syncData) {
            const data = JSON.parse(syncData);
            
            // Se os dados são recentes (menos de 2 minutos)
            if (Date.now() - data.timestamp < 120000) {
                // Atualiza usuários se necessário
                const currentUsers = JSON.parse(localStorage.getItem('users') || '[]');
                if (JSON.stringify(currentUsers) !== JSON.stringify(data.users)) {
                    localStorage.setItem('users', JSON.stringify(data.users));
                }
                
                // Atualiza compras se necessário
                const currentPurchases = JSON.parse(localStorage.getItem('ifmine_purchases') || '[]');
                if (JSON.stringify(currentPurchases) !== JSON.stringify(data.purchases)) {
                    localStorage.setItem('ifmine_purchases', JSON.stringify(data.purchases));
                }
                
                // Se há um usuário logado na sincronização, atualiza a sessão
                if (data.userId && !sessionStorage.getItem('loggedInUser')) {
                    sessionStorage.setItem('loggedInUser', data.userId);
                    this.updateUI();
                }
            }
        }
    }

    // Verifica dados de sincronização ao carregar
    checkSyncData() {
        setTimeout(() => this.checkRemoteSync(), 1000);
    }

    // Atualiza a UI após sincronização
    updateUI() {
        const loggedInUser = sessionStorage.getItem('loggedInUser');
        if (loggedInUser) {
            // Dispara evento customizado para atualizar a UI
            window.dispatchEvent(new CustomEvent('authStateChanged', {
                detail: { user: loggedInUser }
            }));
        }
    }

    // Limpa dados de sincronização
    clearSync() {
        localStorage.removeItem(this.SYNC_KEY);
    }
}

// Inicializa o sistema de sincronização
const multiDeviceAuth = new MultiDeviceAuth();