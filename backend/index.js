const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/api/version', (req, res) => {
  res.json({
    version: db.isSqlite ? '1.2.0-offline-sqlite' : '1.2.0-pg',
    mode: db.isSqlite ? 'offline-sqlite' : 'online-postgres',
    date: '2027-01-02T11:40:00',
  });
});

// Log requests
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

// Ensure tables exist if DB wasn't reachable at boot
app.use('/api', async (req, res, next) => {
  if (!tablesInitialized && req.path !== '/version') {
    await initTables();
  }
  next();
});

// Helper for sending error responses
const handleError = (res, err, status = 500) => {
  console.error(err);
  res.status(status).json({ error: err.message || 'Internal Server Error' });
};

const getUserId = (req) => {
  return parseInt(req.headers['x-user-id'] || '1', 10);
};

const monthRangeCondition = (idx) => {
  if (db.isSqlite) {
    return `date >= $${idx} AND date < date($${idx}, '+1 month')`;
  }
  return `date >= $${idx}::date AND date < ($${idx}::date + INTERVAL '1 month')`;
};

const dateCompareExpr = (idx) => (db.isSqlite ? `$${idx}` : `$${idx}::date`);
const searchOperator = () => (db.isSqlite ? 'LIKE' : 'ILIKE');

const DEFAULT_CATEGORIES = [
  // Income
  { name: 'เงินเดือน', type: 'income', color: '#10B981', icon: 'salary' },
  { name: 'ฟรีแลนซ์/งานเสริม', type: 'income', color: '#3B82F6', icon: 'freelance' },
  { name: 'การลงทุน/ปันผล', type: 'income', color: '#8B5CF6', icon: 'investment' },
  { name: 'อื่นๆ (รายรับ)', type: 'income', color: '#6B7280', icon: 'other-income' },
  // Expense
  { name: 'อาหารและเครื่องดื่ม', type: 'expense', color: '#EF4444', icon: 'food' },
  { name: 'เดินทาง/น้ำมัน', type: 'expense', color: '#F59E0B', icon: 'transport' },
  { name: 'ช้อปปิ้ง', type: 'expense', color: '#EC4899', icon: 'shopping' },
  { name: 'ที่อยู่อาศัย/ค่าเช่า', type: 'expense', color: '#3B82F6', icon: 'housing' },
  { name: 'สาธารณูปโภค (น้ำ/ไฟ/เน็ต)', type: 'expense', color: '#06B6D4', icon: 'utilities' },
  { name: 'สุขภาพและยารักษาโรค', type: 'expense', color: '#14B8A6', icon: 'health' },
  { name: 'ความบันเทิง/พักผ่อน', type: 'expense', color: '#8B5CF6', icon: 'entertainment' },
  { name: 'อื่นๆ (รายจ่าย)', type: 'expense', color: '#6B7280', icon: 'other-expense' },
  { name: 'เหลือใช้', type: 'expense', color: '#007aff', icon: 'wallet' },
];

const seedDefaultCategories = async (userId) => {
  for (const cat of DEFAULT_CATEGORIES) {
    await db.query(
      `INSERT INTO categories (name, type, color, icon, user_id)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, name, type) DO NOTHING`,
      [cat.name, cat.type, cat.color, cat.icon || 'other', userId]
    );
  }
};

// -------------------------------------------------------------
// AUTH ENDPOINT
// -------------------------------------------------------------
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const { rows } = await db.query(
      'SELECT id, username FROM users WHERE username = $1 AND password = $2',
      [username.trim().toLowerCase(), password.trim()]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Username หรือ Password ไม่ถูกต้อง' });
    }

    const user = rows[0];

    // Auto-seed categories if they don't have any
    const { rows: check } = await db.query(
      'SELECT COUNT(*) AS count FROM categories WHERE user_id = $1',
      [user.id]
    );
    if (parseInt(check[0].count, 10) === 0) {
      await seedDefaultCategories(user.id);
    }

    res.json({ success: true, user });
  } catch (err) {
    handleError(res, err);
  }
});

// -------------------------------------------------------------
// USER PROFILE ENDPOINTS
// -------------------------------------------------------------
app.get('/api/user/profile', async (req, res) => {
  try {
    const userId = getUserId(req);
    const sql = db.isSqlite
      ? `SELECT id, username, allowance_start_date, allowance_target_date FROM users WHERE id = $1`
      : `SELECT id, username,
                TO_CHAR(allowance_start_date, 'YYYY-MM-DD') AS allowance_start_date,
                TO_CHAR(allowance_target_date, 'YYYY-MM-DD') AS allowance_target_date
         FROM users WHERE id = $1`;

    const { rows } = await db.query(sql, [userId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      id: rows[0].id,
      username: rows[0].username,
      allowance_start_date: rows[0].allowance_start_date || null,
      allowance_target_date: rows[0].allowance_target_date || null,
    });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/user/profile', async (req, res) => {
  try {
    const userId = getUserId(req);
    const { allowance_start_date, allowance_target_date } = req.body;

    if (allowance_start_date !== undefined && allowance_target_date !== undefined) {
      await db.query(
        'UPDATE users SET allowance_start_date = $1, allowance_target_date = $2 WHERE id = $3',
        [allowance_start_date || null, allowance_target_date || null, userId]
      );
    } else if (allowance_start_date !== undefined) {
      await db.query(
        'UPDATE users SET allowance_start_date = $1 WHERE id = $2',
        [allowance_start_date || null, userId]
      );
    } else if (allowance_target_date !== undefined) {
      await db.query(
        'UPDATE users SET allowance_target_date = $1 WHERE id = $2',
        [allowance_target_date || null, userId]
      );
    }

    res.json({ message: 'Profile updated successfully', allowance_start_date, allowance_target_date });
  } catch (err) {
    handleError(res, err);
  }
});

// -------------------------------------------------------------
// CATEGORIES ENDPOINTS
// -------------------------------------------------------------
app.get('/api/categories', async (req, res) => {
  try {
    const userId = getUserId(req);

    const { rows: check } = await db.query(
      'SELECT COUNT(*) AS count FROM categories WHERE user_id = $1',
      [userId]
    );
    if (parseInt(check[0].count, 10) === 0) {
      await seedDefaultCategories(userId);
    }

    const { rows } = await db.query(
      'SELECT * FROM categories WHERE user_id = $1 ORDER BY type, name',
      [userId]
    );
    res.json(rows);
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/categories', async (req, res) => {
  try {
    const userId = getUserId(req);
    const { name, type, color, icon } = req.body;
    if (!name || !type) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const { rows } = await db.query(
      `INSERT INTO categories (name, type, color, icon, user_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [name, type, color || '#3B82F6', icon || 'other', userId]
    );
    res.status(201).json({ id: rows[0].id, name, type, color, icon });
  } catch (err) {
    handleError(res, err);
  }
});

app.delete('/api/categories/:id', async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    const { rows: cats } = await db.query(
      'SELECT name FROM categories WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    if (cats.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }
    const catName = cats[0].name;

    const { rows: txs } = await db.query(
      'SELECT COUNT(*) AS count FROM transactions WHERE category = $1 AND user_id = $2',
      [catName, userId]
    );
    if (parseInt(txs[0].count, 10) > 0) {
      return res.status(400).json({
        error: 'ไม่สามารถลบหมวดหมู่นี้ได้ เนื่องจากมีรายการธุรกรรมบันทึกไว้ในหมวดหมู่นี้อยู่',
      });
    }

    await db.query('DELETE FROM categories WHERE id = $1 AND user_id = $2', [id, userId]);
    await db.query('DELETE FROM budgets WHERE category = $1 AND user_id = $2', [catName, userId]);

    res.json({ message: 'Category deleted successfully', id: parseInt(id, 10) });
  } catch (err) {
    handleError(res, err);
  }
});

app.put('/api/categories/:id', async (req, res) => {
  const client = await db.connect();
  try {
    const userId = getUserId(req);
    const { id } = req.params;
    const { name, color } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    await client.query('BEGIN');

    const { rows: cats } = await client.query(
      'SELECT name FROM categories WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    if (cats.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Category not found' });
    }
    const oldName = cats[0].name;
    const newName = name.trim();

    await client.query(
      'UPDATE categories SET name = $1, color = $2 WHERE id = $3 AND user_id = $4',
      [newName, color || '#3B82F6', id, userId]
    );

    if (oldName !== newName) {
      await client.query(
        'UPDATE transactions SET category = $1 WHERE category = $2 AND user_id = $3',
        [newName, oldName, userId]
      );
      await client.query(
        'UPDATE budgets SET category = $1 WHERE category = $2 AND user_id = $3',
        [newName, oldName, userId]
      );
    }

    await client.query('COMMIT');
    res.json({ id: parseInt(id, 10), name: newName, color });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    handleError(res, err);
  } finally {
    client.release();
  }
});

// -------------------------------------------------------------
// TRANSACTIONS ENDPOINTS
// -------------------------------------------------------------
app.get('/api/transactions', async (req, res) => {
  try {
    const userId = getUserId(req);
    const { month, startDate, endDate, type, category, search } = req.query;
    const params = [userId];
    let query = 'SELECT * FROM transactions WHERE user_id = $1';

    if (month) {
      params.push(`${month}-01`);
      query += ` AND ${monthRangeCondition(params.length)}`;
    } else {
      if (startDate) {
        params.push(startDate);
        query += ` AND date >= ${dateCompareExpr(params.length)}`;
      }
      if (endDate) {
        params.push(endDate);
        query += ` AND date <= ${dateCompareExpr(params.length)}`;
      }
    }
    if (type) {
      params.push(type);
      query += ` AND type = $${params.length}`;
    }
    if (category) {
      params.push(category);
      query += ` AND category = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      const op = searchOperator();
      query += ` AND (description ${op} $${idx} OR category ${op} $${idx})`;
    }

    query += ' ORDER BY date DESC, id DESC';

    const { rows } = await db.query(query, params);
    res.json(rows);
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/transactions', async (req, res) => {
  try {
    const userId = getUserId(req);
    const { date, type, category, amount, description } = req.body;
    if (!date || !type || !category || amount === undefined) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const { rows } = await db.query(
      `INSERT INTO transactions (date, type, category, amount, description, user_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [date, type, category, amount, description || '', userId]
    );
    res.status(201).json({ id: rows[0].id, date, type, category, amount, description });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/transactions/bulk', async (req, res) => {
  try {
    const userId = getUserId(req);
    const transactions = req.body;
    if (!Array.isArray(transactions) || transactions.length === 0) {
      return res.status(400).json({ error: 'Body must be a non-empty array of transactions' });
    }

    const placeholders = [];
    const flatValues = [];
    let paramIndex = 1;

    for (const tx of transactions) {
      if (!tx.date || !tx.type || !tx.category || tx.amount === undefined) {
        return res.status(400).json({ error: 'Some transactions are missing required fields' });
      }
      placeholders.push(
        `($${paramIndex}, $${paramIndex + 1}, $${paramIndex + 2}, $${paramIndex + 3}, $${paramIndex + 4}, $${paramIndex + 5})`
      );
      flatValues.push(tx.date, tx.type, tx.category, tx.amount, tx.description || '', userId);
      paramIndex += 6;
    }

    const result = await db.query(
      `INSERT INTO transactions (date, type, category, amount, description, user_id)
       VALUES ${placeholders.join(', ')}`,
      flatValues
    );

    res.status(201).json({ message: `Successfully imported ${result.rowCount} transactions` });
  } catch (err) {
    handleError(res, err);
  }
});

app.put('/api/transactions/:id', async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;
    const { date, type, category, amount, description } = req.body;

    if (!date || !type || !category || amount === undefined) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = await db.query(
      `UPDATE transactions
       SET date = $1, type = $2, category = $3, amount = $4, description = $5
       WHERE id = $6 AND user_id = $7`,
      [date, type, category, amount, description || '', id, userId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Transaction not found or unauthorized' });
    }

    res.json({ id: parseInt(id, 10), date, type, category, amount, description });
  } catch (err) {
    handleError(res, err);
  }
});

app.delete('/api/transactions/:id', async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;
    const result = await db.query(
      'DELETE FROM transactions WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Transaction not found or unauthorized' });
    }
    res.json({ message: 'Transaction deleted successfully', id: parseInt(id, 10) });
  } catch (err) {
    handleError(res, err);
  }
});

// -------------------------------------------------------------
// BUDGETS ENDPOINTS
// -------------------------------------------------------------
app.get('/api/budgets', async (req, res) => {
  try {
    const userId = getUserId(req);
    const { month } = req.query;
    if (!month) {
      return res.status(400).json({ error: 'Month parameter (YYYY-MM) is required' });
    }
    const { rows } = await db.query(
      'SELECT * FROM budgets WHERE month = $1 AND user_id = $2',
      [month, userId]
    );
    res.json(rows);
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/budgets', async (req, res) => {
  try {
    const userId = getUserId(req);
    const { category, amount, month } = req.body;
    if (!category || amount === undefined || !month) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    await db.query(
      `INSERT INTO budgets (category, amount, month, user_id)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, category, month)
       DO UPDATE SET amount = EXCLUDED.amount`,
      [category, amount, month, userId]
    );

    res.json({ message: 'Budget set successfully', category, amount, month });
  } catch (err) {
    handleError(res, err);
  }
});

// -------------------------------------------------------------
// SUMMARY / ANALYTICS ENDPOINTS
// -------------------------------------------------------------
app.get('/api/summary', async (req, res) => {
  try {
    const userId = getUserId(req);
    const { month } = req.query;
    if (!month) {
      return res.status(400).json({ error: 'Month parameter (YYYY-MM) is required' });
    }

    const startDate = `${month}-01`;
    const rangeCond = monthRangeCondition(1);

    const { rows: totals } = await db.query(
      `SELECT
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS "totalIncome",
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS "totalExpense"
       FROM transactions
       WHERE ${rangeCond} AND user_id = $2`,
      [startDate, userId]
    );

    const { rows: categoryBreakdown } = await db.query(
      `SELECT category, SUM(amount) AS amount, '#6B7280' AS color
       FROM transactions
       WHERE ${rangeCond} AND type = 'expense' AND user_id = $2
       GROUP BY category`,
      [startDate, userId]
    );

    const { rows: dbCategories } = await db.query(
      "SELECT name, color FROM categories WHERE type = 'expense' AND user_id = $1",
      [userId]
    );
    const colorMap = {};
    dbCategories.forEach((c) => {
      colorMap[c.name] = c.color;
    });

    const breakdownWithColors = categoryBreakdown.map((item) => ({
      ...item,
      color: colorMap[item.category] || '#6B7280',
    }));

    const { rows: budgets } = await db.query(
      'SELECT category, amount FROM budgets WHERE month = $1 AND user_id = $2',
      [month, userId]
    );

    const totalIncome = parseFloat(totals[0].totalIncome || 0);
    const totalExpense = parseFloat(totals[0].totalExpense || 0);

    res.json({
      month,
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      breakdown: breakdownWithColors,
      budgets,
    });
  } catch (err) {
    handleError(res, err);
  }
});

// -------------------------------------------------------------
// INVESTMENTS ENDPOINTS & DB INIT
// -------------------------------------------------------------
let tablesInitialized = false;
let initPromise = null;

async function initSqliteTables() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
        color TEXT NOT NULL,
        icon TEXT NOT NULL,
        user_id INTEGER DEFAULT 1,
        UNIQUE (user_id, name, type)
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
        category TEXT NOT NULL,
        amount REAL NOT NULL,
        description TEXT,
        user_id INTEGER DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS budgets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category TEXT NOT NULL,
        amount REAL NOT NULL,
        month TEXT NOT NULL,
        user_id INTEGER DEFAULT 1,
        UNIQUE (user_id, category, month)
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        allowance_start_date TEXT DEFAULT NULL,
        allowance_target_date TEXT DEFAULT NULL
    )
  `);

  await db.query(`
    INSERT INTO users (id, username, password) VALUES
    (1, 'oat', '123'),
    (2, 'beem', '123')
    ON CONFLICT (username) DO NOTHING
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS investments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        symbol TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('BUY', 'SELL', 'DEPOSIT', 'WITHDRAW')),
        shares REAL NOT NULL,
        price REAL NOT NULL,
        commission REAL DEFAULT 0,
        notes TEXT,
        user_id INTEGER DEFAULT 1
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS stock_prices (
        symbol TEXT PRIMARY KEY,
        current_price REAL NOT NULL,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

async function initPostgresTables() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(50) NOT NULL,
        type VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense')),
        color VARCHAR(7) NOT NULL,
        icon VARCHAR(30) NOT NULL,
        user_id INT DEFAULT 1,
        UNIQUE (user_id, name, type)
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS transactions (
        id SERIAL PRIMARY KEY,
        date DATE NOT NULL,
        type VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense')),
        category VARCHAR(50) NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        description VARCHAR(255),
        user_id INT DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS budgets (
        id SERIAL PRIMARY KEY,
        category VARCHAR(50) NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        month VARCHAR(7) NOT NULL,
        user_id INT DEFAULT 1,
        UNIQUE (user_id, category, month)
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE,
        password VARCHAR(100) NOT NULL,
        allowance_start_date DATE DEFAULT NULL,
        allowance_target_date DATE DEFAULT NULL
    )
  `);

  await db.query(`
    INSERT INTO users (id, username, password) VALUES
    (1, 'oat', '123'),
    (2, 'beem', '123')
    ON CONFLICT (username) DO NOTHING
  `);

  await db.query(`
    SELECT setval(
      pg_get_serial_sequence('users', 'id'),
      COALESCE((SELECT MAX(id) FROM users), 1)
    )
  `);

  await db.query(`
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
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS stock_prices (
        symbol VARCHAR(15) PRIMARY KEY,
        current_price DECIMAL(16, 6) NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const tablesWithUserId = ['categories', 'budgets', 'transactions', 'investments'];
  for (const table of tablesWithUserId) {
    await db.query(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS user_id INT DEFAULT 1`);
  }
  await db.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS allowance_start_date DATE DEFAULT NULL');
  await db.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS allowance_target_date DATE DEFAULT NULL');
}

async function initTables() {
  if (tablesInitialized) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      if (db.isSqlite) {
        await initSqliteTables();
      } else {
        await initPostgresTables();
      }

      // Seed default categories for default users if empty
      for (const uid of [1, 2]) {
        const { rows: check } = await db.query(
          'SELECT COUNT(*) AS count FROM categories WHERE user_id = $1',
          [uid]
        );
        if (parseInt(check[0].count, 10) === 0) {
          await seedDefaultCategories(uid);
        }
      }

      tablesInitialized = true;
      console.log(
        `${db.isSqlite ? 'SQLite' : 'PostgreSQL'} database migration and tables check completed successfully.`
      );
    } catch (err) {
      console.error('Error during initTables:', err);
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
}

app.get('/api/investments', async (req, res) => {
  try {
    const userId = getUserId(req);
    const { rows } = await db.query(
      'SELECT * FROM investments WHERE user_id = $1 ORDER BY date DESC, id DESC',
      [userId]
    );
    res.json(rows);
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/investments', async (req, res) => {
  try {
    const userId = getUserId(req);
    const { date, symbol, type, shares, price, commission, notes } = req.body;
    if (!date || !symbol || !type || shares === undefined || shares === null || price === undefined || price === null) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const cleanSymbol = symbol.toUpperCase().trim();
    const { rows } = await db.query(
      `INSERT INTO investments (date, symbol, type, shares, price, commission, notes, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [date, cleanSymbol, type, parseFloat(shares), parseFloat(price), parseFloat(commission || 0), notes || '', userId]
    );

    await db.query(
      `INSERT INTO stock_prices (symbol, current_price)
       VALUES ($1, $2)
       ON CONFLICT (symbol) DO NOTHING`,
      [cleanSymbol, parseFloat(price)]
    );

    res.status(201).json({ id: rows[0].id, date, symbol: cleanSymbol, type, shares, price, commission, notes });
  } catch (err) {
    handleError(res, err);
  }
});

app.delete('/api/investments/:id', async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;
    const result = await db.query(
      'DELETE FROM investments WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Transaction not found or unauthorized' });
    }
    res.json({ message: 'Deleted successfully', id: parseInt(id, 10) });
  } catch (err) {
    handleError(res, err);
  }
});

app.delete('/api/investments/symbol/:symbol', async (req, res) => {
  try {
    const userId = getUserId(req);
    const { symbol } = req.params;
    const cleanSymbol = symbol.toUpperCase().trim();
    await db.query(
      'DELETE FROM investments WHERE symbol = $1 AND user_id = $2',
      [cleanSymbol, userId]
    );
    res.json({ message: `Successfully deleted holding for ${cleanSymbol}` });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/investments/prices', async (req, res) => {
  try {
    const { symbol, current_price } = req.body;
    if (!symbol || current_price === undefined) {
      return res.status(400).json({ error: 'Symbol and current_price are required' });
    }
    const cleanSymbol = symbol.toUpperCase().trim();
    await db.query(
      `INSERT INTO stock_prices (symbol, current_price)
       VALUES ($1, $2)
       ON CONFLICT (symbol)
       DO UPDATE SET current_price = EXCLUDED.current_price, updated_at = CURRENT_TIMESTAMP`,
      [cleanSymbol, parseFloat(current_price)]
    );
    res.json({ message: 'Stock price updated successfully', symbol: cleanSymbol, current_price });
  } catch (err) {
    handleError(res, err);
  }
});

app.get('/api/investments/portfolio', async (req, res) => {
  try {
    const userId = getUserId(req);
    const { rows: txs } = await db.query(
      'SELECT * FROM investments WHERE user_id = $1 ORDER BY date ASC, id ASC',
      [userId]
    );
    const { rows: prices } = await db.query('SELECT * FROM stock_prices');

    const priceMap = {};
    prices.forEach((p) => {
      priceMap[p.symbol] = parseFloat(p.current_price);
    });

    const portfolio = {};

    txs.forEach((t) => {
      if (t.type === 'DEPOSIT' || t.type === 'WITHDRAW') return;
      const symbol = t.symbol;
      const type = t.type;
      const shares = parseFloat(t.shares);
      const price = parseFloat(t.price);
      const comm = parseFloat(t.commission || 0);

      if (!portfolio[symbol]) {
        portfolio[symbol] = {
          symbol,
          remainingShares: 0,
          totalBuyShares: 0,
          totalBuyCost: 0,
          totalSellShares: 0,
          totalSellRevenue: 0,
          averageBuyCost: 0,
        };
      }

      const p = portfolio[symbol];
      if (type === 'BUY') {
        p.remainingShares += shares;
        p.totalBuyShares += shares;
        p.totalBuyCost += shares * price + comm;
      } else if (type === 'SELL') {
        p.remainingShares -= shares;
        p.totalSellShares += shares;
        p.totalSellRevenue += shares * price - comm;
      }
    });

    const holdings = [];
    let totalInvestedCapital = 0;
    let totalCurrentValue = 0;

    Object.keys(portfolio).forEach((symbol) => {
      const p = portfolio[symbol];
      p.averageBuyCost = p.totalBuyShares > 0 ? p.totalBuyCost / p.totalBuyShares : 0;

      if (p.remainingShares > 0) {
        const currentPrice = priceMap[symbol] !== undefined ? priceMap[symbol] : p.averageBuyCost;
        const investedCapital = p.remainingShares * p.averageBuyCost;
        const currentValue = p.remainingShares * currentPrice;
        const profitLoss = currentValue - investedCapital;
        const profitLossPercent = investedCapital > 0 ? (profitLoss / investedCapital) * 100 : 0;

        totalInvestedCapital += investedCapital;
        totalCurrentValue += currentValue;

        holdings.push({
          symbol,
          remainingShares: p.remainingShares,
          averageBuyCost: p.averageBuyCost,
          currentPrice,
          investedCapital,
          currentValue,
          profitLoss,
          profitLossPercent,
        });
      }
    });

    res.json({
      holdings,
      totalInvestedCapital,
      totalCurrentValue,
      totalGainLoss: totalCurrentValue - totalInvestedCapital,
      totalGainLossPercent:
        totalInvestedCapital > 0 ? ((totalCurrentValue - totalInvestedCapital) / totalInvestedCapital) * 100 : 0,
    });
  } catch (err) {
    handleError(res, err);
  }
});

// Serve built frontend static files in Offline / Standalone mode
const frontendDistDir = path.join(__dirname, '..', 'frontend', 'dist');
if ((process.env.SERVE_STATIC === 'true' || db.isSqlite) && fs.existsSync(frontendDistDir)) {
  app.use(express.static(frontendDistDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(frontendDistDir, 'index.html'));
  });
}

async function startServer() {
  const connected = await db.checkConnection(2, 2000);
  if (connected) {
    await initTables();
  }
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT} (${db.isSqlite ? 'Offline SQLite' : 'PostgreSQL'})`);
  });
}

startServer();
