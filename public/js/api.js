// Cliente API para comunicação com o backend
class APIClient {
    constructor() {
        this.baseURL = window.location.origin;
        this.token = localStorage.getItem('authToken');
    }

    setToken(token) {
        this.token = token;
        localStorage.setItem('authToken', token);
    }

    removeToken() {
        this.token = null;
        localStorage.removeItem('authToken');
    }

    async request(endpoint, options = {}) {
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        };

        if (this.token) {
            config.headers['Authorization'] = `Bearer ${this.token}`;
        }

        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || `Erro ${response.status}: ${response.statusText}`);
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // ==================== AUTH ====================
    async register(userData) {
        return this.request('/api/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    }

    async login(credentials) {
        return this.request('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials)
        });
    }

    async adminLogin(credentials) {
        return this.request('/api/admin/login', {
            method: 'POST',
            body: JSON.stringify(credentials)
        });
    }

    // ==================== VIPs ====================
    async getVIPs() {
        return this.request('/api/vips');
    }

    // ==================== PURCHASES ====================
    async createPurchase(purchaseData) {
        return this.request('/api/purchases', {
            method: 'POST',
            body: JSON.stringify(purchaseData)
        });
    }

    async getUserPurchases() {
        return this.request('/api/purchases');
    }

    async getAllPurchases() {
        return this.request('/api/admin/purchases');
    }

    async updatePurchaseStatus(id, status) {
        return this.request(`/api/admin/purchases/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ status })
        });
    }

    async deletePurchase(id) {
        return this.request(`/api/admin/purchases/${id}`, {
            method: 'DELETE'
        });
    }

    // ==================== HEALTH ====================
    async healthCheck() {
        return this.request('/health');
    }

    async getInfo() {
        return this.request('/api/info');
    }
}

// Instância global da API
window.apiClient = new APIClient();