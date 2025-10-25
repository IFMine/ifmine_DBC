// Dados dos VIPs atualizados para Dragon Block C
const vipData = [
    {
        id: 'saiyajin',
        name: 'Saiyajin',
        price: 'R$ 14,99',
        features: [
            'Transformação Kaioken x100',
            'Area de farm vip Saiyajin',
            'Aura Personalizada',
            'Tag [Saiyajin] no chat',
            '5K TP Inicial'
        ],
        color: 'var(--dbz-orange)'
    },
    {
        id: 'super_saiyajin',
        name: 'Super Saiyajin',
        price: 'R$ 29,99',
        features: [
            'Todas as vantagens do Saiyajin (menos formas e areas de farm)',
            'Transformação Kaioken XGOGOL',
            'Aura Personalizada',
            'Tag [Super Saiyajin] no chat',
            'Area de farm vip SSJ',
            '10K TP Inicial'
        ],
        color: 'var(--dbz-yellow)'
    },
    {
        id: 'divine',
        name: 'Super Saiyajin 3',
        price: 'R$ 49,99',
        features: [
            'Todas as vantagens anteriores (menos formas e areas de farm)',
            'Transformação em Ikari',
            'Tag [Divine Saiyajin] no chat',
            'Area de farm vip SSJ3',
            'Aura divina personalizada',
            'Suporte prioritário 24/7',
            '15K TP Inicial'
        ],
        color: 'var(--dbz-ki)'
    }
];

// Renderiza os cards de VIP
function renderVipCards() {
    const vipOptions = document.getElementById('vipOptions');
    vipOptions.innerHTML = '';
    
    vipData.forEach(vip => {
        const card = document.createElement('div');
        card.className = 'vip-card';
        
        card.innerHTML = `
            <div class="vip-card-header" style="background: ${vip.color}">
                <h3>${vip.name}</h3>
                <p>Pacote ${vip.name}</p>
            </div>
            <div class="vip-card-body">
                <ul class="vip-features">
                    ${vip.features.map(feature => `<li>${feature}</li>`).join('')}
                </ul>
                <div class="vip-price">${vip.price}</div>
            </div>
            <div class="vip-card-footer">
                <button class="btn btn-primary btn-block buy-btn" data-vip="${vip.id}">
                    <i class="fas fa-bolt"></i> Comprar Agora
                </button>
            </div>
        `;
        
        vipOptions.appendChild(card);
    });
    
    // Adiciona eventos aos botões de compra
    document.querySelectorAll('.buy-btn').forEach(button => {
        button.addEventListener('click', function() {
            const vipType = this.getAttribute('data-vip');
            const loggedInUser = localStorage.getItem('loggedInUser');
            
            if (!loggedInUser) {
                alert('Por favor, faça login para comprar um VIP.');
                window.location.href = 'login.html?redirect=' + encodeURIComponent(window.location.pathname);
                return;
            }
            
            window.location.href = 'payment.html?vip=' + vipType;
        });
    });
}

// Inicializa quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', renderVipCards);