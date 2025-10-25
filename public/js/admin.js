// Sistema Administrativo Avançado com Sincronização Multi-Dispositivo
document.addEventListener('DOMContentLoaded', function() {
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
        totalSales: document.getElementById('totalSales'),
        pendingSales: document.getElementById('pendingSales'),
        totalRevenue: document.getElementById('totalRevenue'),
        purchasesTable: document.getElementById('purchasesTable'),
        userSearch: document.getElementById('userSearch'),
        statusFilter: document.getElementById('statusFilter'),
        dateFrom: document.getElementById('dateFrom'),
        dateTo: document.getElementById('dateTo'),
        applyFilters: document.getElementById('applyFilters'),
        resetFilters: document.getElementById('resetFilters'),
        exportCSV: document.getElementById('exportCSV'),
        exportJSON: document.getElementById('exportJSON'),
        userModal: document.getElementById('userModal'),
        modalClose: document.getElementById('modalClose'),
        modalUserDetails: document.getElementById('modalUserDetails')
    };

    let allPurchases = [];
    let currentFilters = {
        search: '',
        status: 'all',
        dateFrom: '',
        dateTo: ''
    };

    // Inicializa sistema de sincronização
    let adminSyncSystem = null;

    // Verificar se já está autenticado
    checkAdminAuth();

    // Event Listeners
    elements.adminLoginBtn.addEventListener('click', handleAdminLogin);
    elements.refreshBtn.addEventListener('click', loadAdminData);
    elements.logoutAdminBtn.addEventListener('click', handleAdminLogout);
    elements.applyFilters.addEventListener('click', applyFilters);
    elements.resetFilters.addEventListener('click', resetFilters);
    elements.exportCSV.addEventListener('click', exportToCSV);
    elements.exportJSON.addEventListener('click', exportToJSON);
    elements.modalClose.addEventListener('click', closeModal);

    // Sincronização em tempo real
    window.addEventListener('adminDataUpdated', function(e) {
        allPurchases = e.detail.purchases;
        applyFilters();
        showMessage('📡 Dados sincronizados em tempo real!', 'success');
    });

    // Enter key for login
    elements.adminPassword.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') handleAdminLogin();
    });

    function handleAdminLogin() {
        const username = elements.adminUsername.value.trim();
        const password = elements.adminPassword.value;

        if (username === ADMIN_CREDENTIALS.username && password === ADMIN_CREDENTIALS.password) {
            localStorage.setItem('adminAuthenticated', 'true');
            showAdminPanel();
            initializeSyncSystem();
            loadAdminData();
            showMessage('🔓 Acesso concedido! Painel admin sincronizado.', 'success');
        } else {
            showMessage('❌ Credenciais inválidas!', 'error');
        }
    }

    function initializeSyncSystem() {
        if (!adminSyncSystem) {
            adminSyncSystem = adminSync;
            
            // Adiciona botão de sincronização manual
            addSyncButton();
        }
    }

    function addSyncButton() {
        const syncBtn = document.createElement('button');
        syncBtn.className = 'btn btn-outline';
        syncBtn.id = 'manualSyncBtn';
        syncBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Sincronizar';
        syncBtn.title = 'Forçar sincronização entre dispositivos';
        
        syncBtn.addEventListener('click', function() {
            if (adminSyncSystem.forceSync()) {
                showMessage('🔄 Sincronização manual iniciada...', 'info');
            }
        });

        // Adiciona ao painel de ações
        const adminActions = document.querySelector('.admin-actions');
        if (adminActions) {
            adminActions.prepend(syncBtn);
        }
    }

    function checkAdminAuth() {
        if (localStorage.getItem('adminAuthenticated') === 'true') {
            showAdminPanel();
            initializeSyncSystem();
            loadAdminData();
        }
    }

    function showAdminPanel() {
        elements.adminLogin.style.display = 'none';
        elements.adminPanel.style.display = 'block';
        
        // Set default date range to last 30 days
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        elements.dateFrom.value = thirtyDaysAgo.toISOString().split('T')[0];
        elements.dateTo.value = new Date().toISOString().split('T')[0];
        
        // Adiciona informações de sincronização
        addSyncInfo();
    }

    function addSyncInfo() {
        const syncInfo = document.createElement('div');
        syncInfo.className = 'sync-info';
        syncInfo.innerHTML = `
            <div style="
                background: rgba(0, 255, 136, 0.1);
                border: 1px solid var(--dbz-ki);
                border-radius: 8px;
                padding: 0.75rem;
                margin: 1rem 0;
                text-align: center;
                font-size: 0.9rem;
                color: var(--dbz-ki);
            ">
                <i class="fas fa-satellite-dish"></i> 
                <strong>Sistema Multi-Dispositivo Ativo</strong> - 
                Dados sincronizados automaticamente a cada 15 segundos
            </div>
        `;
        
        const adminStats = document.querySelector('.admin-stats');
        if (adminStats) {
            adminStats.appendChild(syncInfo);
        }
    }

    function handleAdminLogout() {
        localStorage.removeItem('adminAuthenticated');
        elements.adminLogin.style.display = 'block';
        elements.adminPanel.style.display = 'none';
        elements.adminUsername.value = '';
        elements.adminPassword.value = '';
        showMessage('👋 Logout realizado com sucesso!', 'info');
    }

    function loadAdminData() {
        // Usa dados sincronizados do adminSync
        if (adminSyncSystem) {
            adminSyncSystem.forceSync();
        }
        
        // Carrega dados do localStorage (que agora está sincronizado)
        allPurchases = JSON.parse(localStorage.getItem('ifmine_purchases')) || [];
        applyFilters();
        updateCharts();
        updateRecentActivity();
        
        showMessage('📊 Dados atualizados com sucesso!', 'success');
    }

    function applyFilters() {
        currentFilters.search = elements.userSearch.value.toLowerCase();
        currentFilters.status = elements.statusFilter.value;
        currentFilters.dateFrom = elements.dateFrom.value;
        currentFilters.dateTo = elements.dateTo.value;

        let filteredPurchases = allPurchases.filter(purchase => {
            // Search filter
            const searchMatch = !currentFilters.search || 
                purchase.username.toLowerCase().includes(currentFilters.search) ||
                getVipDisplayName(purchase.vip).toLowerCase().includes(currentFilters.search) ||
                (purchase.coupon && purchase.coupon.toLowerCase().includes(currentFilters.search)) ||
                purchase.code.toLowerCase().includes(currentFilters.search);

            // Status filter
            const statusMatch = currentFilters.status === 'all' || purchase.status === currentFilters.status;

            // Date filter
            let dateMatch = true;
            if (currentFilters.dateFrom) {
                const purchaseDate = new Date(purchase.date.split('T')[0]);
                const filterFrom = new Date(currentFilters.dateFrom);
                dateMatch = dateMatch && purchaseDate >= filterFrom;
            }
            if (currentFilters.dateTo) {
                const purchaseDate = new Date(purchase.date.split('T')[0]);
                const filterTo = new Date(currentFilters.dateTo);
                dateMatch = dateMatch && purchaseDate <= filterTo;
            }

            return searchMatch && statusMatch && dateMatch;
        });

        updateStats(filteredPurchases);
        updatePurchasesTable(filteredPurchases);
    }

    function resetFilters() {
        elements.userSearch.value = '';
        elements.statusFilter.value = 'all';
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        elements.dateFrom.value = thirtyDaysAgo.toISOString().split('T')[0];
        elements.dateTo.value = new Date().toISOString().split('T')[0];
        applyFilters();
    }

    function updateStats(purchases) {
        const total = purchases.length;
        const pending = purchases.filter(p => p.status === 'pending_review').length;
        const approved = purchases.filter(p => p.status === 'approved').length;
        const revenue = purchases.reduce((sum, purchase) => sum + purchase.amount, 0);

        elements.totalSales.textContent = total;
        elements.pendingSales.textContent = pending;
        elements.totalRevenue.textContent = `R$ ${revenue.toFixed(2).replace('.', ',')}`;

        // Update additional stats
        const approvedSales = document.getElementById('approvedSales');
        const rejectedSales = document.getElementById('rejectedSales');
        
        if (approvedSales) approvedSales.textContent = approved;
        if (rejectedSales) rejectedSales.textContent = purchases.filter(p => p.status === 'rejected').length;
    }

    function updateCharts() {
        // VIP Distribution Chart
        const vipDistribution = {};
        allPurchases.forEach(purchase => {
            vipDistribution[purchase.vip] = (vipDistribution[purchase.vip] || 0) + 1;
        });

        const vipChart = document.getElementById('vipChart');
        if (vipChart) {
            vipChart.innerHTML = '';

            Object.entries(vipDistribution).forEach(([vip, count]) => {
                const maxCount = Math.max(...Object.values(vipDistribution));
                const height = maxCount > 0 ? (count / maxCount) * 100 : 0;
                
                const bar = document.createElement('div');
                bar.className = 'chart-bar';
                bar.style.height = `${height}%`;
                bar.innerHTML = `
                    <div class="chart-value">${count}</div>
                    <div class="chart-label">${getVipDisplayName(vip)}</div>
                `;
                vipChart.appendChild(bar);
            });
        }

        // Revenue Chart (Last 7 days)
        const revenueChart = document.getElementById('revenueChart');
        if (revenueChart) {
            revenueChart.innerHTML = '';

            const last7Days = [];
            for (let i = 6; i >= 0; i--) {
                const date = new Date();
                date.setDate(date.getDate() - i);
                last7Days.push(date.toISOString().split('T')[0]);
            }

            const dailyRevenue = last7Days.map(date => {
                const dayRevenue = allPurchases
                    .filter(p => p.date.startsWith(date))
                    .reduce((sum, p) => sum + p.amount, 0);
                return dayRevenue;
            });

            const maxRevenue = Math.max(...dailyRevenue) || 1;

            last7Days.forEach((date, index) => {
                const height = (dailyRevenue[index] / maxRevenue) * 100;
                const dayName = new Date(date).toLocaleDateString('pt-BR', { weekday: 'short' });
                
                const bar = document.createElement('div');
                bar.className = 'chart-bar';
                bar.style.height = `${height}%`;
                bar.innerHTML = `
                    <div class="chart-value">R$ ${dailyRevenue[index].toFixed(0)}</div>
                    <div class="chart-label">${dayName}</div>
                `;
                revenueChart.appendChild(bar);
            });
        }
    }

    function updateRecentActivity() {
        const activityList = document.getElementById('recentActivity');
        if (!activityList) return;

        const recentPurchases = [...allPurchases]
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 10);

        activityList.innerHTML = '';

        if (recentPurchases.length === 0) {
            activityList.innerHTML = '<p class="no-data">Nenhuma atividade recente</p>';
            return;
        }

        recentPurchases.forEach(purchase => {
            const activityItem = document.createElement('div');
            activityItem.className = 'activity-item';
            
            let iconClass = 'purchase';
            let icon = 'fa-shopping-cart';
            let action = 'comprou';

            if (purchase.status === 'approved') {
                iconClass = 'approval';
                icon = 'fa-check';
                action = 'foi aprovado';
            } else if (purchase.status === 'rejected') {
                iconClass = 'rejection';
                icon = 'fa-times';
                action = 'foi rejeitado';
            }

            activityItem.innerHTML = `
                <div class="activity-icon ${iconClass}">
                    <i class="fas ${icon}"></i>
                </div>
                <div class="activity-content">
                    <strong>${purchase.username}</strong> ${action} ${getVipDisplayName(purchase.vip)}
                    <div class="activity-time">${formatTimeAgo(new Date(purchase.date))}</div>
                </div>
                <div class="activity-amount">R$ ${purchase.amount.toFixed(2)}</div>
            `;

            activityList.appendChild(activityItem);
        });
    }

    function updatePurchasesTable(purchases) {
        if (purchases.length === 0) {
            elements.purchasesTable.innerHTML = `
                <div class="no-data-container">
                    <p class="no-data">Nenhuma compra encontrada com os filtros atuais.</p>
                    <p class="sync-info-text">
                        <i class="fas fa-info-circle"></i>
                        O sistema está sincronizado entre dispositivos. 
                        Compras realizadas em qualquer lugar aparecerão aqui.
                    </p>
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

        purchases.reverse().forEach((purchase, index) => {
            const date = new Date(purchase.date).toLocaleDateString('pt-BR');
            const time = new Date(purchase.date).toLocaleTimeString('pt-BR');
            const statusClass = purchase.status === 'approved' ? 'status-approved' : 
                              purchase.status === 'rejected' ? 'status-rejected' : 'status-pending';

            html += `
                <div class="table-row">
                    <span class="user-cell" onclick="showUserDetails('${purchase.username}')">
                        <i class="fas fa-user"></i> ${purchase.username}
                    </span>
                    <span>${getVipDisplayName(purchase.vip)}</span>
                    <span>R$ ${purchase.amount.toFixed(2).replace('.', ',')}</span>
                    <span title="${time}">${date}</span>
                    <span class="status ${statusClass}">${getStatusDisplay(purchase.status)}</span>
                    <span class="actions">
                        ${purchase.status === 'pending_review' ? `
                            <button class="btn-action approve" data-code="${purchase.code}" title="Aprovar">
                                <i class="fas fa-check"></i>
                            </button>
                            <button class="btn-action reject" data-code="${purchase.code}" title="Rejeitar">
                                <i class="fas fa-times"></i>
                            </button>
                        ` : ''}
                        <button class="btn-action view" data-code="${purchase.code}" title="Ver Detalhes">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn-action delete" data-code="${purchase.code}" title="Excluir">
                            <i class="fas fa-trash"></i>
                        </button>
                    </span>
                </div>
            `;
        });

        elements.purchasesTable.innerHTML = html;

        // Adicionar eventos aos botões
        document.querySelectorAll('.btn-action.approve').forEach(btn => {
            btn.addEventListener('click', () => updatePurchaseStatus(btn.dataset.code, 'approved'));
        });

        document.querySelectorAll('.btn-action.reject').forEach(btn => {
            btn.addEventListener('click', () => updatePurchaseStatus(btn.dataset.code, 'rejected'));
        });

        document.querySelectorAll('.btn-action.view').forEach(btn => {
            btn.addEventListener('click', () => viewPurchaseDetails(btn.dataset.code));
        });

        document.querySelectorAll('.btn-action.delete').forEach(btn => {
            btn.addEventListener('click', () => deletePurchase(btn.dataset.code));
        });
    }

    function updatePurchaseStatus(code, status) {
        const purchaseIndex = allPurchases.findIndex(p => p.code === code);
        if (purchaseIndex === -1) {
            showMessage('❌ Compra não encontrada!', 'error');
            return;
        }
        
        allPurchases[purchaseIndex].status = status;
        allPurchases[purchaseIndex].reviewedAt = new Date().toISOString();
        allPurchases[purchaseIndex].reviewedBy = 'Admin';
        
        // Atualiza localStorage e sincroniza
        localStorage.setItem('ifmine_purchases', JSON.stringify(allPurchases));
        if (adminSyncSystem) {
            adminSyncSystem.syncData();
        }
        
        applyFilters();
        
        const action = status === 'approved' ? 'aprovada' : 'rejeitada';
        showMessage(`✅ Compra ${action} com sucesso!`, 'success');
    }

    function deletePurchase(code) {
        if (confirm('⚠️ Tem certeza que deseja excluir esta compra? Esta ação não pode ser desfeita.')) {
            allPurchases = allPurchases.filter(p => p.code !== code);
            localStorage.setItem('ifmine_purchases', JSON.stringify(allPurchases));
            
            if (adminSyncSystem) {
                adminSyncSystem.syncData();
            }
            
            applyFilters();
            showMessage('🗑️ Compra excluída com sucesso!', 'success');
        }
    }

    function viewPurchaseDetails(code) {
        const purchase = allPurchases.find(p => p.code === code);
        if (!purchase) {
            showMessage('❌ Compra não encontrada!', 'error');
            return;
        }
        
        const details = `
            <strong>Detalhes da Compra:</strong><br><br>
            <div class="user-details-grid">
                <div class="detail-item">
                    <label>Usuário:</label>
                    <span>${purchase.username}</span>
                </div>
                <div class="detail-item">
                    <label>VIP:</label>
                    <span>${getVipDisplayName(purchase.vip)}</span>
                </div>
                <div class="detail-item">
                    <label>Valor Original:</label>
                    <span>R$ ${purchase.originalAmount?.toFixed(2) || purchase.amount.toFixed(2)}</span>
                </div>
                <div class="detail-item">
                    <label>Valor Pago:</label>
                    <span>R$ ${purchase.amount.toFixed(2)}</span>
                </div>
                <div class="detail-item">
                    <label>Cupom:</label>
                    <span>${purchase.coupon || 'Nenhum'}</span>
                </div>
                <div class="detail-item">
                    <label>Método de Pagamento:</label>
                    <span>${purchase.paymentMethod || 'PIX'}</span>
                </div>
                <div class="detail-item">
                    <label>Data da Compra:</label>
                    <span>${new Date(purchase.date).toLocaleString('pt-BR')}</span>
                </div>
                <div class="detail-item">
                    <label>Status:</label>
                    <span class="status ${purchase.status === 'approved' ? 'status-approved' : purchase.status === 'rejected' ? 'status-rejected' : 'status-pending'}">
                        ${getStatusDisplay(purchase.status)}
                    </span>
                </div>
                ${purchase.reviewedAt ? `
                <div class="detail-item">
                    <label>Revisado em:</label>
                    <span>${new Date(purchase.reviewedAt).toLocaleString('pt-BR')}</span>
                </div>
                <div class="detail-item">
                    <label>Revisado por:</label>
                    <span>${purchase.reviewedBy || 'Sistema'}</span>
                </div>
                ` : ''}
            </div>
            <div class="detail-item" style="grid-column: 1 / -1;">
                <label>Comprovante:</label>
                <span>${purchase.proof || 'Não enviado'}</span>
            </div>
            <div class="detail-item" style="grid-column: 1 / -1;">
                <label>Código Discord:</label>
                <span style="font-family: monospace; background: rgba(0,0,0,0.3); padding: 0.5rem; border-radius: 5px; display: block;">
                    ${purchase.code}
                </span>
            </div>
        `;
        
        alert(details);
    }

    function showUserDetails(username) {
        const userPurchases = allPurchases.filter(p => p.username === username);
        const totalSpent = userPurchases.reduce((sum, p) => sum + p.amount, 0);
        const firstPurchase = userPurchases.length > 0 ? 
            new Date(userPurchases[userPurchases.length - 1].date).toLocaleDateString('pt-BR') : 'N/A';

        elements.modalUserDetails.innerHTML = `
            <h3><i class="fas fa-user"></i> ${username}</h3>
            <div class="user-details-grid">
                <div class="detail-item">
                    <label>Total de Compras:</label>
                    <span>${userPurchases.length}</span>
                </div>
                <div class="detail-item">
                    <label>Total Gasto:</label>
                    <span>R$ ${totalSpent.toFixed(2)}</span>
                </div>
                <div class="detail-item">
                    <label>Primeira Compra:</label>
                    <span>${firstPurchase}</span>
                </div>
                <div class="detail-item">
                    <label>VIPs Comprados:</label>
                    <span>${[...new Set(userPurchases.map(p => getVipDisplayName(p.vip)))].join(', ')}</span>
                </div>
            </div>
            <h4 style="margin-top: 1.5rem;">Histórico de Compras:</h4>
            ${userPurchases.map(purchase => `
                <div style="padding: 0.5rem; border-bottom: 1px solid rgba(255,255,255,0.1);">
                    ${getVipDisplayName(purchase.vip)} - R$ ${purchase.amount.toFixed(2)} - 
                    <span class="status ${purchase.status === 'approved' ? 'status-approved' : purchase.status === 'rejected' ? 'status-rejected' : 'status-pending'}">
                        ${getStatusDisplay(purchase.status)}
                    </span> - 
                    ${new Date(purchase.date).toLocaleDateString('pt-BR')}
                </div>
            `).join('')}
        `;

        elements.userModal.style.display = 'flex';
    }

    function closeModal() {
        elements.userModal.style.display = 'none';
    }

    function exportToCSV() {
        const headers = ['Usuário', 'VIP', 'Valor', 'Cupom', 'Status', 'Data', 'Método Pagamento'];
        const csvContent = [
            headers.join(','),
            ...allPurchases.map(p => [
                p.username,
                getVipDisplayName(p.vip),
                p.amount,
                p.coupon || 'Nenhum',
                getStatusDisplay(p.status),
                new Date(p.date).toLocaleDateString('pt-BR'),
                p.paymentMethod || 'PIX'
            ].join(','))
        ].join('\n');

        downloadFile(csvContent, 'vendas_ifmine.csv', 'text/csv');
        showMessage('📄 Dados exportados para CSV!', 'success');
    }

    function exportToJSON() {
        const jsonContent = JSON.stringify(allPurchases, null, 2);
        downloadFile(jsonContent, 'vendas_ifmine.json', 'application/json');
        showMessage('📁 Dados exportados para JSON!', 'success');
    }

    function downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function getVipDisplayName(vipType) {
        const vipNames = {
            'saiyajin': 'Saiyajin',
            'super_saiyajin': 'Super Saiyajin',
            'divine': 'Divine Saiyajin'
        };
        return vipNames[vipType] || vipType;
    }

    function getStatusDisplay(status) {
        const statusMap = {
            'pending_review': 'Pendente',
            'approved': 'Aprovado',
            'rejected': 'Rejeitado'
        };
        return statusMap[status] || status;
    }

    function formatTimeAgo(date) {
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Agora mesmo';
        if (diffMins < 60) return `${diffMins} min atrás`;
        if (diffHours < 24) return `${diffHours} h atrás`;
        if (diffDays === 1) return 'Ontem';
        return `${diffDays} dias atrás`;
    }

    function showMessage(message, type) {
        // Remove mensagens anteriores
        document.querySelectorAll('.flash-message').forEach(msg => msg.remove());
        
        const msg = document.createElement('div');
        msg.className = `flash-message ${type}`;
        msg.textContent = message;
        document.body.appendChild(msg);
        
        setTimeout(() => {
            msg.remove();
        }, 4000);
    }

    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === elements.userModal) {
            closeModal();
        }
    });
});

// Global function for user details
function showUserDetails(username) {
    // Esta função será chamada pelos eventos onclick nos templates
    console.log('Show user details:', username);
}