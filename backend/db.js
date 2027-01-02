const fs = require('fs');
const path = require('path');
const { Pool, types } = require('pg');

const isSqlite =
  process.env.DB_MODE === 'sqlite' ||
  (!process.env.DATABASE_URL && !process.env.PGHOST && !process.env.DB_HOST);

function normalizeParam(val) {
  if (val === undefined) return null;
  if (typeof val === 'boolean') return val ? 1 : 0;
  return val;
}

function createSqliteAdapter() {
  const { DatabaseSync } = require('node:sqlite');
  const dbPath =
    process.env.SQLITE_PATH ||
    path.join(__dirname, 'data', 'finflow-offline.db');

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const sqlite = new DatabaseSync(dbPath);
  sqlite.exec('PRAGMA journal_mode = WAL;');
  sqlite.exec('PRAGMA foreign_keys = ON;');

  const runQuery = (text, params = []) => {
    const sql = text.replace(/\$(\d+)/g, '?$1');
    const bound = (params || []).map(normalizeParam);
    const stmt = sqlite.prepare(sql);
    const returnsRows =
      /\bRETURNING\b/i.test(sql) || /^\s*(SELECT|PRAGMA|WITH)\b/i.test(sql);

    if (returnsRows) {
      const rows = stmt.all(...bound);
      return { rows, rowCount: rows.length };
    }
    const info = stmt.run(...bound);
    return { rows: [], rowCount: Number(info.changes || 0) };
  };

  return {
    isSqlite: true,
    dbPath,
    sqlite,
    query: async (text, params) => runQuery(text, params),
    connect: async () => ({
      query: async (text, params) => runQuery(text, params),
      release: () => {},
    }),
    checkConnection: async () => {
      console.log(`Connected to local SQLite database: ${dbPath}`);
      return true;
    },
    pool: null,
  };
}

function createPostgresAdapter() {
  // Return DATE (OID 1082) as plain 'YYYY-MM-DD' string to match frontend expectations across timezones
  types.setTypeParser(1082, (val) => val);

  const buildPoolConfig = () => {
    const rawUrl = process.env.DATABASE_URL;

    if (rawUrl) {
      // Strip sslmode query param so explicit ssl config controls TLS verification cleanly (Aiven uses self-signed CA)
      let connectionString = rawUrl;
      let needsSsl =
        process.env.DB_SSL === 'true' ||
        rawUrl.includes('aivencloud.com') ||
        rawUrl.includes('sslmode=');

      try {
        const parsed = new URL(rawUrl);
        if (parsed.searchParams.has('sslmode')) {
          const mode = parsed.searchParams.get('sslmode');
          if (mode && mode !== 'disable') {
            needsSsl = true;
          }
          parsed.searchParams.delete('sslmode');
          connectionString = parsed.toString();
        }
      } catch {
        // Fallback to raw connection string if URL parsing fails
      }

      return {
        connectionString,
        ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
        max: 10,
      };
    }

    const host = process.env.PGHOST || process.env.DB_HOST || 'db';
    const useSsl =
      process.env.DB_SSL === 'true' ||
      host.includes('aivencloud.com') ||
      process.env.PGSSLMODE === 'require';

    return {
      host,
      user: process.env.PGUSER || process.env.DB_USER || 'finance_user',
      password:
        process.env.PGPASSWORD || process.env.DB_PASSWORD || 'finance_pass_123',
      database:
        process.env.PGDATABASE || process.env.DB_DATABASE || 'finance_db',
      port: parseInt(process.env.PGPORT || process.env.DB_PORT || '5432', 10),
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
      max: 10,
    };
  };

  const pool = new Pool(buildPoolConfig());

  async function checkConnection(retries = 5, delay = 5000) {
    for (let i = 0; i < retries; i++) {
      try {
        const client = await pool.connect();
        console.log('Successfully connected to PostgreSQL database!');
        client.release();
        return true;
      } catch (err) {
        console.error(
          `Database connection attempt ${i + 1} failed:`,
          err.message
        );
        if (i < retries - 1) {
          console.log(`Retrying in ${delay / 1000} seconds...`);
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }
    }
    console.error('Could not connect to database after all retries.');
    return false;
  }

  return {
    isSqlite: false,
    query: (text, params) => pool.query(text, params),
    connect: () => pool.connect(),
    checkConnection,
    pool,
  };
}

module.exports = isSqlite ? createSqliteAdapter() : createPostgresAdapter();
