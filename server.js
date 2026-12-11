// Vercel entry point.
// Vercel auto-detects `server.js` at the project root and runs it as a
// single Vercel Function. The actual Express app lives in backend/server.js.
import app from './backend/server.js';

export default app;
