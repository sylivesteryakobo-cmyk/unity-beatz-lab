# Unity Beatz Lab

**Sauti ya Umoja. Nguvu ya Ubunifu.**

Unity Beatz Lab is a Tanzania-focused music platform where creators can:
- generate lyrics and beats with AI,
- record vocals and mix in the browser,
- publish songs and get votes/comments/plays,
- upload/sell/list beats in a local marketplace,
- join creator challenges.

## Core Features
- AI lyrics (Gemini) + beat generation (MusicGen/HF Space endpoint)
- Browser studio: record vocals + mix vocal + beat (Web Audio)
- Songs feed (trending/new/plays), song pages, voting, comments, bookmarks
- Beat marketplace (TZS pricing, license type, likes, plays, producer profiles)
- Challenges + submissions
- Auth (JWT) + MySQL backend + local uploads

## Tech Stack
- Frontend: HTML/CSS/Vanilla JS (served by Express static)
- Backend: Node.js + Express
- Database: MySQL
- AI: Gemini (lyrics), MusicGen API/Space (beats)

## Quick Start (Local)
```bash
npm run setup
copy backend\.env.example backend\.env
# edit backend/.env (MySQL + JWT + GEMINI_API_KEY + HF_MUSICGEN_SPACE_URL)
npm run dev
```
App: `http://localhost:3001`

## Database (for hosting upload / GitHub)
- Import-ready SQL: `unity_beatz_lab.sql`
- Full schema (includes DB create for local): `scripts/setup-mysql.sql`

## Important Env Vars
- `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE`
- `JWT_SECRET`
- `GEMINI_API_KEY`
- `HF_MUSICGEN_SPACE_URL` (and optional `HF_API_TOKEN`)

## Notes
- Uploaded files are stored in `public/uploads/` (ignored by git except `.gitkeep`).
- Payments are currently request/order intent (no mobile money gateway integrated yet).
