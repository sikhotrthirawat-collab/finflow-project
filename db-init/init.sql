-- PostgreSQL Initial Schema for Local Finance App

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(100) NOT NULL,
    allowance_start_date DATE DEFAULT NULL,
    allowance_target_date DATE DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    type VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense')),
    color VARCHAR(7) NOT NULL,
    icon VARCHAR(30) NOT NULL,
    user_id INT DEFAULT 1,
    UNIQUE (user_id, name, type)
);

CREATE TABLE IF NOT EXISTS transactions (
    id SERIAL PRIMARY KEY,
    date DATE NOT NULL,
    type VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense')),
    category VARCHAR(50) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    description VARCHAR(255),
    user_id INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS budgets (
    id SERIAL PRIMARY KEY,
    category VARCHAR(50) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    month VARCHAR(7) NOT NULL,
    user_id INT DEFAULT 1,
    UNIQUE (user_id, category, month)
);

CREATE TABLE IF NOT EXISTS investments (
    id SERIAL PRIMARY KEY,
    date DATE NOT NULL,
    symbol VARCHAR(15) NOT NULL,
    type VARCHAR(10) NOT NULL CHECK (type IN ('BUY', 'SELL', 'DEPOSIT', 'WITHDRAW')),
    shares DECIMAL(16, 7) NOT NULL,
    price DECIMAL(16, 6) NOT NULL,
    commission DECIMAL(10, 2) DEFAULT 0,
    notes VARCHAR(255),
    user_id INT DEFAULT 1
);

CREATE TABLE IF NOT EXISTS stock_prices (
    symbol VARCHAR(15) PRIMARY KEY,
    current_price DECIMAL(16, 6) NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO users (id, username, password) VALUES
(1, 'oat', '123'),
(2, 'beem', '123')
ON CONFLICT (username) DO NOTHING;

SELECT setval(
    pg_get_serial_sequence('users', 'id'),
    COALESCE((SELECT MAX(id) FROM users), 1)
);
