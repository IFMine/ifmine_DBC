// Sistema Admin com API Railway
document.addEventListener('DOMContentLoaded', function() {
    initializeAdminSystem();
});

function initializeAdminSystem() {
    const ADMIN_CREDENTIALS = {
        username: 'Doomslayer782',
        password: 'OM@GA8989'
    };

    const elements = {
        adminLogin: document.getElementById('adminLogin'),
        adminPanel: document.getElementById('adminPanel'),
        adminUsername: document.getElementById('adminUsername'),
        adminPassword: document.getElementById('adminPassword'),
        adminLoginBtn: document.getElementById('adminLoginBtn'),
        refreshBtn: document.getElementById('refreshBtn'),
        logoutAdminBtn: document.getElementById('logoutAdminBtn'),
        purchasesTable: document.getElementById('purchasesTable'),
        userSearch: document.getElementById('userSearch'),
        statusFilter: document.getElementById('statusFilter'),
        dateFrom: document.getElementById('dateFrom'),
        dateTo: document.getElementById('dateTo'),
        applyFilters: document.getElementById('applyFilters'),
        resetFilters: document.getElementById('resetFilters'),
        exportCSV: document.getElementById('exportCSV'),
        exportJSON: document.getElementById('exportJSON')
    };

    let allPurchases = [];
    let currentFilters = {
        search: '',
        status: 'all',
        dateFrom: '',
        dateTo: ''
    };

    // Event Listeners
    elements.adminLoginBtn.addEventListener('click', handleAdminLogin);
    elements.refreshBtn.addEventListener('click', loadAdminData);
    elements.logoutAdminBtn.addEventListener('click', handleAdminLogout);
    elements.applyFilters.addEventListener('click', applyFilters);
    elements.resetFilters.addEventListener('click', resetFilters);
    elements.exportCSV.addEventListener('click', exportToCSV);
    elements.exportJSON.addEventListener('click', exportToJSON);

    // Enter para login
    elements.adminPassword.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') handleAdminLogin();
    });

    // Verificar autenticação existente
    checkAdminAuth();

    async function handleAdminLogin() {
        const username = elements.adminUsername.value.trim();
        const password = elements.adminPassword.value;

        try {
            const result = await window.apiClient.adminLogin({ username, password });
            
            window.apiClient.setToken(result.token);
            localStorage.setItem('adminAuthenticated', 'true');
            
            showAdminPanel();
            await loadAdminData();
            
            showMessage('🔓 Acesso admin concedido!', 'success');
            
        } catch (error) {
            showMessage('❌ ' + error.message, 'error');
        }
    }

    function checkAdminAuth() {
        if (localStorage.getItem('adminAuthenticated') === 'true') {
            showAdminPanel();
            loadAdminData();
        }
    }

    function showAdminPanel() {
        elements.adminLogin.style.display = 'none';
        elements.adminPanel.style.display = 'block';
        
        // Configurar datas padrão
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        elements.dateFrom.valueAsDate = thirtyDaysAgo;
        elements.dateTo.valueAsDate = new Date();
    }

    function handleAdminLogout() {
        localStorage.removeItem('adminAuthenticated');
        window.apiClient.removeToken();
        
        elements.adminLogin.style.display = 'block';
        elements.adminPanel.style.display = 'none';
        elements.adminUsername.value = '';
        elements.adminPassword.value = '';
        
        showMessage('👋 Logout realizado!', 'info');
    }

    async function loadAdminData() {
        try {
            const result = await window.apiClient.getAllPurchases();
            
            if (result.success) {
                allPurchases = result.purchases;
                updateStats(result.stats);
                applyFilters();
                showMessage('📊 Dados atualizados!', 'success');
            } else {
                throw new Error(result.error);
            }
            
        } catch (error) {
            showMessage('❌ Erro ao carregar dados: ' + error.message, 'error');
        }
    }

    function updateStats(stats) {
        // Atualizar cards de estatísticas
        const elements = {
            totalSales: document.getElementById('totalSales'),
            pendingSales: document.getElementById('pendingSales'),
            approvedSales: document.getElementById('approvedSales'),
            rejectedSales: document.getElementById('rejectedSales'),
            totalRevenue: document.getElementById('totalRevenue')
        };

        if (elements.totalSales) elements.totalSales.textContent = stats.total;
        if (elements.pendingSales) elements.pendingSales.textContent = stats.pending;
        if (elements.approvedSales) elements.approvedSales.textContent = stats.approved;
        if (elements.rejectedSales) elements.rejectedSales.textContent = stats.rejected;
        if (elements.totalRevenue) {
            elements.totalRevenue.textContent = `R$ ${stats.revenue.toFixed(2).replace('.', ',')}`;
        }
    }

    function applyFilters() {
        currentFilters.search = elements.userSearch.value.toLowerCase();
        currentFilters.status = elements.statusFilter.value;
        currentFilters.dateFrom = elements.dateFrom.value;
        currentFilters.dateTo = elements.dateTo.value;

        const filtered = allPurchases.filter(purchase => {
            const searchMatch = !currentFilters.search || 
                purchase.username.toLowerCase().includes(currentFilters.search) ||
                purchase.vipType.toLowerCase().includes(currentFilters.search) ||
                (purchase.coupon && purchase.coupon.toLowerCase().includes(currentFilters.search)) ||
                purchase.code.toLowerCase().includes(currentFilters.search);

            const statusMatch = currentFilters.status === 'all' || purchase.status === currentFilters.status;

            let dateMatch = true;
            if (currentFilters.dateFrom) {
                dateMatch = dateMatch && new Date(purchase.date) >= new Date(currentFilters.dateFrom);
            }
            if (currentFilters.dateTo) {
                dateMatch = dateMatch && new Date(purchase.date) <= new Date(currentFilters.dateTo + 'T23:59:59');
            }

            return searchMatch && statusMatch && dateMatch;
        });

        updatePurchasesTable(filtered);
    }

    function resetFilters() {
        elements.userSearch.value = '';
        elements.statusFilter.value = 'all';
        
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        elements.dateFrom.valueAsDate = thirtyDaysAgo;
        elements.dateTo.valueAsDate = new Date();
        
        applyFilters();
    }

    function updatePurchasesTable(purchases) {
        if (purchases.length === 0) {
            elements.purchasesTable.innerHTML = `
                <div class="no-data">
                    <i class="fas fa-inbox"></i>
                    <p>Nenhuma compra encontrada</p>
                </div>
            `;
            return;
        }

        let html = `
            <div class="table-header">
                <span>Usuário</span>
                <span>VIP</span>
                <span>Valor</span>
                <span>Data</span>
                <span>Status</span>
                <span>Ações</span>
            </div>
        `;

        // Ordenar por data (mais recente primeiro)
        purchases.sort((a, b) => new Date(b.date) - new Date(a.date));

        purchases.forEach(purchase => {
            const date = new Date(purchase.date).toLocaleDateString('pt-BR');
            const statusClass = `status-${purchase.status}`;
            const statusText = getStatusText(purchase.status);

            html += `
                <div class="table-row">
                    <span class="user-cell">
                        <i class="fas fa-user"></i> ${purchase.username}
                    </span>
                    <span>${getVipName(purchase.vipType)}</span>
                    <span>R$ ${parseFloat(purchase.amount).toFixed(2)}</span>
                    <span>${date}</span>
                    <span class="status ${statusClass}">${statusText}</span>
                    <span class="actions">
                        ${purchase.status === 'pending_review' ? `
                            <button class="btn-action approve" onclick="updatePurchaseStatus('${purchase.id}', 'approved')">
                                <i class="fas fa-check"></i>
                            </button>
                            <button class="btn-action reject" onclick="updatePurchaseStatus('${purchase.id}', 'rejected')">
                                <i class="fas fa-times"></i>
                            </button>
                        ` : ''}
                        <button class="btn-action view" onclick="viewPurchaseDetails('${purchase.id}')">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn-action delete" onclick="deletePurchase('${purchase.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </span>
                </div>
            `;
        });

        elements.purchasesTable.innerHTML = html;
    }

    async function updatePurchaseStatus(id, status) {
        if (!confirm(`Tem certeza que deseja ${status === 'approved' ? 'aprovar' : 'rejeitar'} esta compra?`)) {
            return;
        }

        try {
            const result = await window.apiClient.updatePurchaseStatus(id, status);
            
            if (result.success) {
                // Atualizar localmente
                const purchase = allPurchases.find(p => p.id === id);
                if (purchase) {
                    purchase.status = status;
                    purchase.reviewedAt = new Date().toISOString();
                    purchase.reviewedBy = 'Admin';
                }
                
                applyFilters();
                showMessage(`✅ Compra ${status === 'approved' ? 'aprovada' : 'rejeitada'}!`, 'success');
            }
            
        } catch (error) {
            showMessage('❌ Erro ao atualizar: ' + error.message, 'error');
        }
    }

    async function deletePurchase(id) {
        if (!confirm('⚠️ Tem certeza que deseja EXCLUIR esta compra? Esta ação não pode ser desfeita.')) {
            return;
        }

        try {
            const result = await window.apiClient.deletePurchase(id);
            
            if (result.success) {
                allPurchases = allPurchases.filter(p => p.id !== id);
                applyFilters();
                showMessage('🗑️ Compra excluída!', 'success');
            }
            
        } catch (error) {
            showMessage('❌ Erro ao excluir: ' + error.message, 'error');
        }
    }

    function viewPurchaseDetails(id) {
        const purchase = allPurchases.find(p => p.id === id);
        if (!purchase) return;

        const details = `
            <strong>📋 Detalhes da Compra</strong><br><br>
            
            <strong>👤 Usuário:</strong> ${purchase.username}<br>
            <strong>⭐ VIP:</strong> ${getVipName(purchase.vipType)}<br>
            <strong>💰 Valor Original:</strong> R$ ${parseFloat(purchase.originalAmount).toFixed(2)}<br>
            <strong>💵 Valor Pago:</strong> R$ ${parseFloat(purchase.amount).toFixed(2)}<br>
            <strong>🎫 Cupom:</strong> ${purchase.coupon || 'Nenhum'}<br>
            <strong>📅 Data:</strong> ${new Date(purchase.date).toLocaleString('pt-BR')}<br>
            <strong>📦 Status:</strong> ${getStatusText(purchase.status)}<br>
            
            ${purchase.reviewedAt ? `
            <strong>👨‍💼 Revisado em:</strong> ${new Date(purchase.reviewedAt).toLocaleString('pt-BR')}<br>
            <strong>🔧 Revisado por:</strong> ${purchase.reviewedBy || 'Sistema'}<br>
            ` : ''}
            
            <br><strong>🔑 Código Discord:</strong><br>
            <code style="background: #2d3748; padding: 8px; border-radius: 4px; display: block; margin: 5px 0;">
                ${purchase.code}
            </code>
        `;

        alert(details);
    }

    function exportToCSV() {
        const headers = ['Usuário', 'VIP', 'Valor', 'Cupom', 'Status', 'Data', 'Método'];
        const csvContent = [
            headers.join(','),
            ...allPurchases.map(p => [
                p.username,
                getVipName(p.vipType),
                p.amount,
                p.coupon || 'Nenhum',
                p.status,
                new Date(p.date).toLocaleDateString('pt-BR'),
                p.paymentMethod
            ].join(','))
        ].join('\n');

        downloadFile(csvContent, 'ifmine-vendas.csv', 'text/csv');
        showMessage('📄 CSV exportado!', 'success');
    }

    function exportToJSON() {
        const jsonContent = JSON.stringify(allPurchases, null, 2);
        downloadFile(jsonContent, 'ifmine-vendas.json', 'application/json');
        showMessage('📁 JSON exportado!', 'success');
    }

    function downloadFile(content, filename, type) {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }

    function getVipName(type) {
        const names = {
            'saiyajin': 'Saiyajin',
            'super_saiyajin': 'Super Saiyajin', 
            'divine': 'Super Saiyajin 3'
        };
        return names[type] || type;
    }

    function getStatusText(status) {
        const texts = {
            'pending_review': '⏳ Pendente',
            'approved': '✅ Aprovado',
            'rejected': '❌ Rejeitado'
        };
        return texts[status] || status;
    }

    function showMessage(message, type) {
        const msg = document.createElement('div');
        msg.className = `flash-message ${type}`;
        msg.textContent = message;
        msg.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: ${type === 'error' ? '#e53e3e' : type === 'success' ? '#38a169' : '#3182ce'};
            color: white;
            padding: 12px 24px;
            border-radius: 25px;
            z-index: 10000;
            font-weight: 500;
        `;
        
        document.body.appendChild(msg);
        
        setTimeout(() => msg.remove(), 4000);
    }

    // Funções globais para HTML
    window.updatePurchaseStatus = updatePurchaseStatus;
    window.viewPurchaseDetails = viewPurchaseDetails;
    window.deletePurchase = deletePurchase;
}