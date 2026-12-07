import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

let pool = null;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createPool() {
  if (pool) return pool;
  pool = mysql.createPool({
    host: process.env.MYSQL_HOST || 'localhost',
    port: parseInt(process.env.MYSQL_PORT || '3306'),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'unity_beats_lab',
    waitForConnections: true,
    connectionLimit: 10,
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

