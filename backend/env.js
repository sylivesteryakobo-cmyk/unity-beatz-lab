// Load environment variables before any module that reads process.env at
// module-evaluation time (e.g. auth.js). Import this file first in server.js.
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

// backend/.env first, then the repository-root .env (first file wins).
dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config({ path: path.join(ROOT, '.env') });
