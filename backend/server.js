const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// "Banco de dados" em memória (Railway oferece PostgreSQL grátis)
let users = [];
let purchases = [];
let adminCredentials = { 
    username: 'Doomslayer782', 
    password: 'OM@GA8989' 
};

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'ifmine-railway-secret-key-2024';

// Middleware de autenticação
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Token de acesso necessário' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Token inválido' });
        req.user = user;
        next();
    });
};

// ==================== ROTAS PÚBLICAS ====================

// Health Check (obrigatório para Railway)
app.get('/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        message: 'IFMine API está funcionando!',
        timestamp: new Date().toISOString()
    });
});

// Info da API
app.get('/api/info', (req, res) => {
    res.json({
        name: 'IFMine VIP System',
        version: '2.0.0',
        environment: process.env.NODE_ENV || 'development',
        features: ['auth', 'payments', 'admin', 'vip-system']
    });
});

// ==================== AUTENTICAÇÃO ====================

app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;
        
        // Validações
        if (!username || !email || !password) {
            return res.status(400).json({ error: 'Todos os campos são obrigatórios' });
        }

        if (users.find(u => u.username === username)) {
            return res.status(400).json({ error: 'Usuário já existe' });
        }

        if (users.find(u => u.email === email)) {
            return res.status(400).json({ error: 'Email já cadastrado' });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: 'Senha deve ter pelo menos 6 caracteres' });
        }

        // Hash da senha
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const newUser = {
            id: Date.now().toString(),
            username,
            email,
            password: hashedPassword,
            createdAt: new Date().toISOString(),
            lastLogin: new Date().toISOString()
        };

        users.push(newUser);

        // Gerar token JWT
        const token = jwt.sign({ 
            userId: newUser.id, 
            username,
            type: 'user'
        }, JWT_SECRET, { expiresIn: '24h' });

        res.json({
            success: true,
            message: 'Usuário registrado com sucesso!',
            token,
            user: { 
                id: newUser.id,
                username, 
                email,
                createdAt: newUser.createdAt
            }
        });

    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        if (!username || !password) {
            return res.status(400).json({ error: 'Usuário e senha são obrigatórios' });
        }

        const user = users.find(u => u.username === username);
        if (!user) {
            return res.status(400).json({ error: 'Credenciais inválidas' });
        }

        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(400).json({ error: 'Credenciais inválidas' });
        }

        // Atualizar último login
        user.lastLogin = new Date().toISOString();

        const token = jwt.sign({ 
            userId: user.id, 
            username: user.username,
            type: 'user'
        }, JWT_SECRET, { expiresIn: '24h' });

        res.json({
            success: true,
            message: 'Login bem-sucedido!',
            token,
            user: { 
                id: user.id,
                username: user.username, 
                email: user.email,
                lastLogin: user.lastLogin
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// ==================== COMPRAS/VIP ====================

app.get('/api/purchases', authenticateToken, (req, res) => {
    try {
        const userPurchases = purchases.filter(p => p.username === req.user.username);
        res.json({
            success: true,
            purchases: userPurchases
        });
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar compras' });
    }
});

app.post('/api/purchases', authenticateToken, (req, res) => {
    try {
        const { vipType, code, proof, amount, originalAmount, coupon, paymentMethod } = req.body;
        
        if (!vipType || !code) {
            return res.status(400).json({ error: 'Tipo VIP e código são obrigatórios' });
        }

        const newPurchase = {
            id: Date.now().toString(),
            username: req.user.username,
            vipType,
            code,
            proof: proof || 'pending',
            amount: parseFloat(amount) || 0,
            originalAmount: parseFloat(originalAmount) || 0,
            coupon: coupon || null,
            paymentMethod: paymentMethod || 'PIX',
            status: 'pending_review',
            date: new Date().toISOString(),
            reviewedAt: null,
            reviewedBy: null
        };

        purchases.push(newPurchase);

        res.json({
            success: true,
            message: 'Compra registrada com sucesso!',
            purchase: newPurchase
        });

    } catch (error) {
        console.error('Purchase error:', error);
        res.status(500).json({ error: 'Erro ao registrar compra' });
    }
});

// ==================== ADMIN ====================

app.post('/api/admin/login', (req, res) => {
    try {
        const { username, password } = req.body;
        
        if (!username || !password) {
            return res.status(400).json({ error: 'Credenciais são obrigatórias' });
        }

        if (username === adminCredentials.username && password === adminCredentials.password) {
            const token = jwt.sign({ 
                username, 
                isAdmin: true,
                type: 'admin'
            }, JWT_SECRET, { expiresIn: '12h' });

            res.json({ 
                success: true,
                message: 'Login admin bem-sucedido!', 
                token 
            });
        } else {
            res.status(401).json({ error: 'Credenciais admin inválidas' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Erro no login admin' });
    }
});

app.get('/api/admin/purchases', authenticateToken, (req, res) => {
    try {
        if (!req.user.isAdmin) {
            return res.status(403).json({ error: 'Acesso negado - Admin apenas' });
        }

        res.json({
            success: true,
            purchases: purchases,
            stats: {
                total: purchases.length,
                pending: purchases.filter(p => p.status === 'pending_review').length,
                approved: purchases.filter(p => p.status === 'approved').length,
                rejected: purchases.filter(p => p.status === 'rejected').length,
                revenue: purchases.reduce((sum, p) => sum + parseFloat(p.amount), 0)
            }
        });
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar compras' });
    }
});

app.put('/api/admin/purchases/:id', authenticateToken, (req, res) => {
    try {
        if (!req.user.isAdmin) {
            return res.status(403).json({ error: 'Acesso negado' });
        }
        
        const { status } = req.body;
        const purchase = purchases.find(p => p.id === req.params.id);
        
        if (!purchase) {
            return res.status(404).json({ error: 'Compra não encontrada' });
        }

        if (!['approved', 'rejected', 'pending_review'].includes(status)) {
            return res.status(400).json({ error: 'Status inválido' });
        }

        purchase.status = status;
        purchase.reviewedAt = new Date().toISOString();
        purchase.reviewedBy = req.user.username;

        res.json({
            success: true,
            message: `Compra ${status === 'approved' ? 'aprovada' : 'rejeitada'}!`,
            purchase
        });

    } catch (error) {
        res.status(500).json({ error: 'Erro ao atualizar compra' });
    }
});

app.delete('/api/admin/purchases/:id', authenticateToken, (req, res) => {
    try {
        if (!req.user.isAdmin) {
            return res.status(403).json({ error: 'Acesso negado' });
        }

        const index = purchases.findIndex(p => p.id === req.params.id);
        if (index === -1) {
            return res.status(404).json({ error: 'Compra não encontrada' });
        }

        purchases.splice(index, 1);

        res.json({
            success: true,
            message: 'Compra excluída com sucesso!'
        });

    } catch (error) {
        res.status(500).json({ error: 'Erro ao excluir compra' });
    }
});

// ==================== VIP DATA ====================

app.get('/api/vips', (req, res) => {
    const vips = [
        {
            id: 'saiyajin',
            name: 'Saiyajin',
            price: 14.99,
            features: [
                'Transformação Kaioken x100',
                'Area de farm vip Saiyajin',
                'Aura Personalizada',
                'Tag [Saiyajin] no chat',
                '5K TP Inicial'
            ],
            color: '#FF6B00'
        },
        {
            id: 'super_saiyajin',
            name: 'Super Saiyajin',
            price: 29.99,
            features: [
                'Todas as vantagens do Saiyajin',
                'Transformação Kaioken XGOGOL',
                'Aura Personalizada',
                'Tag [Super Saiyajin] no chat',
                'Area de farm vip SSJ',
                '10K TP Inicial'
            ],
            color: '#FFCC00'
        },
        {
            id: 'divine',
            name: 'Super Saiyajin 3',
            price: 49.99,
            features: [
                'Todas as vantagens anteriores',
                'Transformação em Ikari',
                'Tag [Divine Saiyajin] no chat',
                'Area de farm vip SSJ3',
                'Aura divina personalizada',
                'Suporte prioritário 24/7',
                '15K TP Inicial'
            ],
            color: '#00FF88'
        }
    ];

    res.json({ success: true, vips });
});

// ==================== SERVIDOR DE ARQUIVOS ESTÁTICOS ====================

// Servir o frontend para todas as outras rotas
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// ==================== INICIALIZAÇÃO DO SERVIDOR ====================

const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 IFMine Server rodando na porta ${PORT}`);
    console.log(`📍 Health Check: http://localhost:${PORT}/health`);
    console.log(`📊 Ambiente: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔐 Admin: ${adminCredentials.username}`);
});