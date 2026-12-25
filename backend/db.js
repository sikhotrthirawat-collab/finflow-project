const { Pool, types } = require('pg');

// Return DATE (OID 1082) as plain 'YYYY-MM-DD' string to match frontend expectations across timezones
types.setTypeParser(1082, (val) => val);

function buildPoolConfig() {
  const rawUrl = process.env.DATABASE_URL;

  if (rawUrl) {
    // Strip sslmode query param so explicit ssl config controls TLS verification cleanly (Aiven uses self-signed CA)
    let connectionString = rawUrl;
    let needsSsl = process.env.DB_SSL === 'true' || rawUrl.includes('aivencloud.com') || rawUrl.includes('sslmode=');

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
    password: process.env.PGPASSWORD || process.env.DB_PASSWORD || 'finance_pass_123',
    database: process.env.PGDATABASE || process.env.DB_DATABASE || 'finance_db',
    port: parseInt(process.env.PGPORT || process.env.DB_PORT || '5432', 10),
    ssl: useSsl ? { rejectUnauthorized: false } : undefined,
    max: 10,
  };
}

const pool = new Pool(buildPoolConfig());

async function checkConnection(retries = 5, delay = 5000) {
  for (let i = 0; i < retries; i++) {
    try {
      const client = await pool.connect();
      console.log('Successfully connected to PostgreSQL database!');
      client.release();
      return true;
    } catch (err) {
      console.error(`Database connection attempt ${i + 1} failed:`, err.message);
      if (i < retries - 1) {
        console.log(`Retrying in ${delay / 1000} seconds...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
  console.error('Could not connect to database after all retries.');
  return false;
}

module.exports = {
  query: (text, params) => pool.query(text, params),
  connect: () => pool.connect(),
  checkConnection,
  pool,
};
