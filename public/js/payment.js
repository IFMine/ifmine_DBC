// Sistema de Pagamento com API Railway
document.addEventListener('DOMContentLoaded', function() {
    initializePaymentSystem();
});

async function initializePaymentSystem() {
    // Verificar autenticação
    const loggedInUser = localStorage.getItem('loggedInUser');
    if (!loggedInUser) {
        showMessage('🔐 Por favor, faça login para acessar esta página.', 'error');
        setTimeout(() => {
            window.location.href = 'login.html?redirect=' + encodeURIComponent(window.location.pathname);
        }, 2000);
        return;
    }

    // Configurações
    const PIX_KEY = "074.252.931-29";
    const MAX_FILE_SIZE = 5 * 1024 * 1024;

    const VIP_VALUES = {
        'saiyajin': { name: 'Saiyajin', price: 14.99 },
        'super_saiyajin': { name: 'Super Saiyajin', price: 29.99 },
        'divine': { name: 'Super Saiyajin 3', price: 49.99 }
    };

    const VALID_COUPONS = {
        'TECH10': { discount: 10, type: 'percent' },
        'TECH5': { discount: 5, type: 'percent' },
        'GOD': { discount: 5, type: 'fixed' },
        'ABSOLUTO': { discount: 15, type: 'percent', special: true }
    };

    // Elementos
    const elements = {
        vipName: document.getElementById('vipName'),
        vipPrice: document.getElementById('vipPrice'),
        amountDisplay: document.getElementById('amountDisplay'),
        confirmBtn: document.getElementById('confirmPayment'),
        paymentContent: document.getElementById('paymentContent'),
        paymentSuccess: document.getElementById('paymentSuccess'),
        discordCodeInput: document.getElementById('discordCode'),
        paymentProofSection: document.getElementById('paymentProofSection'),
        uploadArea: document.getElementById('uploadArea'),
        proofInput: document.getElementById('proofInput'),
        filePreview: document.getElementById('filePreview'),
        couponInput: document.getElementById('couponInput'),
        applyCouponBtn: document.getElementById('applyCoupon'),
        couponMessage: document.getElementById('couponMessage'),
        originalPriceDisplay: document.getElementById('originalPrice'),
        discountDisplay: document.getElementById('discount'),
        finalPriceDisplay: document.getElementById('finalPrice')
    };
    
    let proofFile = null;
    let currentCoupon = null;
    let originalPrice = 0;
    let finalPrice = 0;
    let currentVipType = null;

    // Inicializar
    const urlParams = new URLSearchParams(window.location.search);
    currentVipType = urlParams.get('vip');

    if (currentVipType && VIP_VALUES[currentVipType]) {
        setupPaymentPage();
    } else {
        window.location.href = 'index.html';
    }

    function setupPaymentPage() {
        const vip = VIP_VALUES[currentVipType];
        originalPrice = vip.price;
        finalPrice = originalPrice;
        
        // Atualizar UI
        elements.vipName.textContent = vip.name;
        elements.vipPrice.textContent = `R$ ${originalPrice.toFixed(2).replace('.', ',')}`;
        elements.amountDisplay.textContent = `R$ ${originalPrice.toFixed(2).replace('.', ',')}`;
        updatePriceDisplays();
        
        // Configurar eventos
        setupEventListeners();
        setupUploadHandlers();
    }

    function setupEventListeners() {
        elements.confirmBtn.addEventListener('click', handlePaymentConfirmation);
        elements.applyCouponBtn.addEventListener('click', applyCoupon);
        elements.couponInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') applyCoupon();
        });

        // Métodos de pagamento
        document.getElementById('pixQrMethod')?.addEventListener('click', () => setActiveMethod('qr'));
        document.getElementById('pixKeyMethod')?.addEventListener('click', () => setActiveMethod('key'));
        document.getElementById('pixCodeMethod')?.addEventListener('click', () => setActiveMethod('code'));

        // Botões de cópia
        document.getElementById('copyPixKey')?.addEventListener('click', copyPixKey);
        document.getElementById('copyPixCode')?.addEventListener('click', copyPixCode);
        document.getElementById('copyDiscordCode')?.addEventListener('click', copyDiscordCode);
    }

    function setActiveMethod(method) {
        // Implementar alternância entre métodos de pagamento
        console.log('Método selecionado:', method);
    }

    function copyPixKey() {
        navigator.clipboard.writeText(PIX_KEY).then(() => {
            showMessage('Chave PIX copiada!', 'success');
        });
    }

    function copyPixCode() {
        // Implementar cópia do código PIX
        showMessage('Código PIX copiado!', 'success');
    }

    function copyDiscordCode() {
        elements.discordCodeInput.select();
        document.execCommand('copy');
        showMessage('Código copiado!', 'success');
    }

    async function applyCoupon() {
        const couponCode = elements.couponInput.value.trim().toUpperCase();
        
        if (!couponCode) {
            showCouponMessage('Por favor, insira um código de cupom', 'error');
            return;
        }
        
        if (VALID_COUPONS[couponCode]) {
            currentCoupon = {
                code: couponCode,
                ...VALID_COUPONS[couponCode]
            };
            
            calculateDiscount();
            showCouponMessage('Cupom aplicado com sucesso!', 'success');
            updatePriceDisplays();
        } else {
            showCouponMessage('Cupom inválido ou expirado', 'error');
            currentCoupon = null;
            resetPrice();
        }
    }

    function calculateDiscount() {
        if (!currentCoupon) {
            finalPrice = originalPrice;
            return;
        }
        
        if (currentCoupon.type === 'percent') {
            finalPrice = originalPrice * (1 - currentCoupon.discount / 100);
        } else {
            finalPrice = originalPrice - currentCoupon.discount;
        }
        
        finalPrice = Math.max(0, parseFloat(finalPrice.toFixed(2)));
    }

    function updatePriceDisplays() {
        elements.amountDisplay.textContent = `R$ ${finalPrice.toFixed(2).replace('.', ',')}`;
        
        if (currentCoupon) {
            elements.originalPriceDisplay.textContent = `R$ ${originalPrice.toFixed(2).replace('.', ',')}`;
            elements.discountDisplay.textContent = currentCoupon.type === 'percent' 
                ? `-${currentCoupon.discount}%` 
                : `-R$ ${currentCoupon.discount.toFixed(2).replace('.', ',')}`;
            elements.finalPriceDisplay.textContent = `R$ ${finalPrice.toFixed(2).replace('.', ',')}`;
            document.querySelector('.price-breakdown').style.display = 'block';
        } else {
            document.querySelector('.price-breakdown').style.display = 'none';
        }
    }

    function resetPrice() {
        finalPrice = originalPrice;
        updatePriceDisplays();
    }

    function showCouponMessage(message, type) {
        elements.couponMessage.textContent = message;
        elements.couponMessage.className = 'coupon-message ' + type;
        setTimeout(() => {
            elements.couponMessage.textContent = '';
            elements.couponMessage.className = 'coupon-message';
        }, 3000);
    }

    function setupUploadHandlers() {
        elements.uploadArea.addEventListener('click', () => elements.proofInput.click());
        elements.proofInput.addEventListener('change', handleFileSelect);

        // Drag and drop
        ['dragover', 'dragleave', 'drop'].forEach(event => {
            elements.uploadArea.addEventListener(event, (e) => {
                e.preventDefault();
                elements.uploadArea.classList.toggle('dragover', event === 'dragover');
                
                if (event === 'drop' && e.dataTransfer.files.length) {
                    elements.proofInput.files = e.dataTransfer.files;
                    handleFileSelect({ target: elements.proofInput });
                }
            });
        });
    }

    function handleFileSelect(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        // Validações
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
        if (!allowedTypes.includes(file.type)) {
            showMessage('Tipo de arquivo não permitido. Use JPG, PNG ou PDF', 'error');
            return;
        }
        
        if (file.size > MAX_FILE_SIZE) {
            showMessage(`Arquivo muito grande. Máximo: ${(MAX_FILE_SIZE / 1024 / 1024).toFixed(0)}MB`, 'error');
            return;
        }
        
        proofFile = file;
        showFilePreview(file);
        elements.paymentProofSection.style.display = 'block';
    }

    function showFilePreview(file) {
        if (file.type.includes('image')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                elements.filePreview.innerHTML = `
                    <div class="preview-item">
                        <img src="${e.target.result}" alt="Preview">
                        <span>${file.name}</span>
                        <button class="btn-remove" onclick="removeProof()">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                `;
            };
            reader.readAsDataURL(file);
        } else {
            elements.filePreview.innerHTML = `
                <div class="preview-item">
                    <i class="fas fa-file-pdf"></i>
                    <span>${file.name}</span>
                    <button class="btn-remove" onclick="removeProof()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `;
        }
    }

    function removeProof() {
        proofFile = null;
        elements.proofInput.value = '';
        elements.filePreview.innerHTML = '';
    }

    async function handlePaymentConfirmation() {
        if (!proofFile) {
            showMessage('📎 Por favor, envie o comprovante de pagamento', 'error');
            elements.paymentProofSection.style.display = 'block';
            return;
        }
        
        await processPayment();
    }

    async function processPayment() {
        try {
            elements.confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processando...';
            elements.confirmBtn.disabled = true;
            
            // Gerar código único
            const discordCode = generateDiscordCode();
            
            // Salvar compra no backend
            await savePurchase(discordCode);
            
            // Mostrar sucesso
            showSuccess(discordCode);
            
        } catch (error) {
            showMessage('❌ Erro ao processar pagamento: ' + error.message, 'error');
            elements.confirmBtn.innerHTML = 'Já efetuei o pagamento';
            elements.confirmBtn.disabled = false;
        }
    }

    function generateDiscordCode() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let code = '';
        for (let i = 0; i < 16; i++) {
            if (i > 0 && i % 4 === 0) code += '-';
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    }

    async function savePurchase(discordCode) {
        const purchaseData = {
            vipType: currentVipType,
            code: discordCode,
            proof: proofFile.name,
            amount: finalPrice,
            originalAmount: originalPrice,
            coupon: currentCoupon ? currentCoupon.code : null,
            paymentMethod: 'PIX'
        };
        
        const result = await window.apiClient.createPurchase(purchaseData);
        
        if (!result.success) {
            throw new Error(result.error || 'Erro ao salvar compra');
        }
        
        return result;
    }

    function showSuccess(discordCode) {
        elements.paymentContent.style.display = 'none';
        elements.paymentSuccess.style.display = 'block';
        elements.discordCodeInput.value = discordCode;
        
        // Registrar evento de sucesso
        console.log('Pagamento processado com sucesso:', {
            vip: currentVipType,
            code: discordCode,
            amount: finalPrice
        });
    }

    function showMessage(message, type = 'info') {
        // Implementar toast messages
        const toast = document.createElement('div');
        toast.className = `flash-message ${type}`;
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: ${type === 'error' ? 'var(--dbz-red)' : 
                         type === 'success' ? 'var(--dbz-ki)' : 'var(--dbz-orange)'};
            color: white;
            padding: 12px 24px;
            border-radius: 25px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.3);
            z-index: 10000;
            font-weight: 500;
        `;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 4000);
    }

    // Funções globais para HTML
    window.removeProof = removeProof;
}