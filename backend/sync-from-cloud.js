const fs = require('fs');
const path = require('path');
const { Pool, types } = require('pg');
const { DatabaseSync } = require('node:sqlite');

types.setTypeParser(1082, (val) => val);

function loadCloudDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;

  const envPath = path.join(__dirname, '.env.cloud');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    const match = content.match(/^DATABASE_URL=(.+)$/m);
    if (match) return match[1].trim().replace(/^["']|["']$/g, '');
  }
  return null;
}

function buildPgPool(rawUrl) {
  let connectionString = rawUrl;
  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.delete('sslmode');
    connectionString = parsed.toString();
  } catch {
    // ignore URL parse error
  }
  return new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });
}

function initSqliteSchema(sqlite) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
        color TEXT NOT NULL,
        icon TEXT NOT NULL,
        user_id INTEGER DEFAULT 1,
        UNIQUE (user_id, name, type)
    );
    CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
        category TEXT NOT NULL,
        amount REAL NOT NULL,
        description TEXT,
        user_id INTEGER DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS budgets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category TEXT NOT NULL,
        amount REAL NOT NULL,
        month TEXT NOT NULL,
        user_id INTEGER DEFAULT 1,
        UNIQUE (user_id, category, month)
    );
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        allowance_start_date TEXT DEFAULT NULL,
        allowance_target_date TEXT DEFAULT NULL
    );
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
    );
    CREATE TABLE IF NOT EXISTS stock_prices (
        symbol TEXT PRIMARY KEY,
        current_price REAL NOT NULL,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

async function main() {
  const cloudUrl = loadCloudDatabaseUrl();
  if (!cloudUrl) {
    console.error('Missing DATABASE_URL (set DATABASE_URL env or create backend/.env.cloud)');
    process.exit(1);
  }

  const dbPath =
    process.env.SQLITE_PATH ||
    path.join(__dirname, 'data', 'finflow-offline.db');
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const pool = buildPgPool(cloudUrl);
  const sqlite = new DatabaseSync(dbPath);
  sqlite.exec('PRAGMA journal_mode = WAL;');
  initSqliteSchema(sqlite);

  try {
    console.log('Connecting to cloud PostgreSQL...');
    const [usersRes, catRes, txRes, budRes, invRes, priceRes] = await Promise.all([
      pool.query(
        `SELECT id, username, password,
                TO_CHAR(allowance_start_date, 'YYYY-MM-DD') AS allowance_start_date,
                TO_CHAR(allowance_target_date, 'YYYY-MM-DD') AS allowance_target_date
         FROM users ORDER BY id`
      ),
      pool.query('SELECT id, name, type, color, icon, user_id FROM categories ORDER BY id'),
      pool.query(
        `SELECT id, TO_CHAR(date, 'YYYY-MM-DD') AS date, type, category, amount, description, user_id,
                TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI:SS') AS created_at
         FROM transactions ORDER BY id`
      ),
      pool.query('SELECT id, category, amount, month, user_id FROM budgets ORDER BY id'),
      pool.query(
        `SELECT id, TO_CHAR(date, 'YYYY-MM-DD') AS date, symbol, type, shares, price, commission, notes, user_id
         FROM investments ORDER BY id`
      ),
      pool.query(
        `SELECT symbol, current_price, TO_CHAR(updated_at, 'YYYY-MM-DD HH24:MI:SS') AS updated_at
         FROM stock_prices ORDER BY symbol`
      ),
    ]);

    sqlite.exec('BEGIN;');
    try {
      sqlite.exec(`
        DELETE FROM transactions;
        DELETE FROM budgets;
        DELETE FROM categories;
        DELETE FROM investments;
        DELETE FROM stock_prices;
        DELETE FROM users;
      `);

      const insUser = sqlite.prepare(
        'INSERT INTO users (id, username, password, allowance_start_date, allowance_target_date) VALUES (?, ?, ?, ?, ?)'
      );
      for (const r of usersRes.rows) {
        insUser.run(r.id, r.username, r.password, r.allowance_start_date || null, r.allowance_target_date || null);
      }

      const insCat = sqlite.prepare(
        'INSERT INTO categories (id, name, type, color, icon, user_id) VALUES (?, ?, ?, ?, ?, ?)'
      );
      for (const r of catRes.rows) {
        insCat.run(r.id, r.name, r.type, r.color, r.icon, r.user_id ?? 1);
      }

      const insTx = sqlite.prepare(
        'INSERT INTO transactions (id, date, type, category, amount, description, user_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      );
      for (const r of txRes.rows) {
        insTx.run(
          r.id,
          r.date,
          r.type,
          r.category,
          Number(r.amount),
          r.description ?? '',
          r.user_id ?? 1,
          r.created_at || new Date().toISOString()
        );
      }

      const insBud = sqlite.prepare(
        'INSERT INTO budgets (id, category, amount, month, user_id) VALUES (?, ?, ?, ?, ?)'
      );
      for (const r of budRes.rows) {
        insBud.run(r.id, r.category, Number(r.amount), r.month, r.user_id ?? 1);
      }

      const insInv = sqlite.prepare(
        'INSERT INTO investments (id, date, symbol, type, shares, price, commission, notes, user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      );
      for (const r of invRes.rows) {
        insInv.run(
          r.id,
          r.date,
          r.symbol,
          r.type,
          Number(r.shares),
          Number(r.price),
          Number(r.commission || 0),
          r.notes ?? '',
          r.user_id ?? 1
        );
      }

      const insPrice = sqlite.prepare(
        'INSERT INTO stock_prices (symbol, current_price, updated_at) VALUES (?, ?, ?)'
      );
      for (const r of priceRes.rows) {
        insPrice.run(r.symbol, Number(r.current_price), r.updated_at || new Date().toISOString());
      }

      // Reset SQLite autoincrement sequences to match max copied id
      const seqTables = ['users', 'categories', 'transactions', 'budgets', 'investments'];
      const updSeq = sqlite.prepare('INSERT OR REPLACE INTO sqlite_sequence (name, seq) VALUES (?, ?)');
      for (const tbl of seqTables) {
        const maxRow = sqlite.prepare(`SELECT COALESCE(MAX(id), 0) AS m FROM ${tbl}`).get();
        if (maxRow && maxRow.m > 0) {
          updSeq.run(tbl, maxRow.m);
        }
      }

      sqlite.exec('COMMIT;');
    } catch (err) {
      sqlite.exec('ROLLBACK;');
      throw err;
    }

    console.log('Sync complete! Copied rows to:', dbPath);
    console.log({
      users: usersRes.rows.length,
      categories: catRes.rows.length,
      transactions: txRes.rows.length,
      budgets: budRes.rows.length,
      investments: invRes.rows.length,
      stock_prices: priceRes.rows.length,
    });
  } finally {
    sqlite.close();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Sync failed:', err);
  process.exit(1);
});
