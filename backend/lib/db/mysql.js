import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

let pool = null;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

function connectionOptions() {
  const url = process.env.MYSQL_URL || process.env.DATABASE_URL;

  if (url) {
    const parsed = new URL(url);
    const needsSsl = process.env.MYSQL_SSL === 'true' || /ssl-mode=required|ssl=true/i.test(url);
    return {
      host: parsed.hostname,
      port: parseInt(parsed.port || '3306', 10),
      user: decodeURIComponent(parsed.username || ''),
      password: decodeURIComponent(parsed.password || ''),
      database: decodeURIComponent(parsed.pathname.replace(/^\//, '')),
      ...(needsSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    };
  }

  return {
    host: process.env.MYSQL_HOST || 'localhost',
    port: parseInt(process.env.MYSQL_PORT || '3306', 10),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'unity_beats_lab',
    ...(process.env.MYSQL_SSL === 'true' ? { ssl: { rejectUnauthorized: false } } : {}),
  };
}

export function createPool() {
  if (pool) return pool;

  const connectionLimit = parseInt(process.env.MYSQL_CONNECTION_LIMIT || '', 10)
    || (process.env.VERCEL ? 3 : 10);

  pool = mysql.createPool({
    ...connectionOptions(),
    waitForConnections: true,
    connectionLimit,
    maxIdle: connectionLimit,
    idleTimeout: 60000,
    queueLimit: 0,
    enableKeepAlive: true,
    namedPlaceholders: false,
  });
  return pool;
}

export async function query(sql, params = []) {
  const p = createPool();
  const [rows] = await p.execute(sql, params);
  return rows;
}

export async function getSingle(sql, params = []) {
  const rows = await query(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export async function initDb() {
  const schemaPath = path.join(__dirname, '..', '..', '..', 'scripts', 'setup-mysql.sql');
  if (!fs.existsSync(schemaPath)) return;
  const raw = fs.readFileSync(schemaPath, 'utf8');
  // Run statements individually (skip CREATE DATABASE/USE for hosted env safety, but keep for local)
  const statements = raw
    .replace(/--.*$/gm, '')
    .split(';')
    .map(s => s.trim())
    .filter(Boolean);
  const conn = await createPool().getConnection();
  try {
    for (const stmt of statements) {
      try {
        await conn.query(stmt);
      } catch (err) {
        // ignore duplicate/exists errors to keep boot resilient
        if (!/exists|Duplicate|already/i.test(err.message)) {
          console.warn('[db:init] skipped:', err.message.split('\n')[0]);
        }
      }
    }
    console.log('[db] schema ready');
  } finally {
    conn.release();
  }
}
