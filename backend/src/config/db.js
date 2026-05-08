const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'mariadb',
  port: parseInt(process.env.DB_PORT) || 3306,
  database: process.env.DB_NAME || 'password_manager',
  user: process.env.DB_USER || 'appuser',
  password: process.env.DB_PASSWORD,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Verify connectivity at startup, with retry — DB container may be slow to accept connections
async function waitForDb(maxAttempts = 30, delayMs = 2000) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const conn = await pool.getConnection();
      await conn.ping();
      conn.release();
      console.log(`[db] Connected to MariaDB (attempt ${attempt})`);
      return;
    } catch (err) {
      console.log(`[db] Connection attempt ${attempt}/${maxAttempts} failed: ${err.code || err.message}`);
      if (attempt === maxAttempts) throw err;
      await new Promise(r => setTimeout(r, delayMs));
    }
  }
}

module.exports = pool;
module.exports.waitForDb = waitForDb;
