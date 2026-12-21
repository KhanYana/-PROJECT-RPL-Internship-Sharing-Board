const { Pool } = require('pg');
require('dotenv').config();

// DATABASE_URL (e.g. Supabase connection string) takes priority over DB_* variables.
const pool = new Pool(
  process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
      }
    : {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432', 10),
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'postgres',
        database: process.env.DB_NAME || 'internship_board',
      }
);

pool.on('connect', () => {
  console.log('[PostgreSQL] Terhubung ke basis data.');
});

pool.on('error', (err) => {
  console.error('[PostgreSQL Error] Masalah tak terduga pada client basis data:', err);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};
