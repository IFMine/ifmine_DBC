const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

// Tabelas SQL
const initSQL = `
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS purchases (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL,
    vip_type VARCHAR(50) NOT NULL,
    code VARCHAR(100) UNIQUE NOT NULL,
    proof TEXT,
    amount DECIMAL(10,2) NOT NULL,
    original_amount DECIMAL(10,2) NOT NULL,
    coupon VARCHAR(50),
    payment_method VARCHAR(50),
    status VARCHAR(20) DEFAULT 'pending_review',
    date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP,
    reviewed_by VARCHAR(50)
);
`;

pool.query(initSQL).then(() => console.log('Tabelas criadas/inicializadas'));