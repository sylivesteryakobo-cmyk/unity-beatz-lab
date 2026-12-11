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
- `MYSQL_URL` **or** `DATABASE_URL` (hosted MySQL, recommended in production)
- `MYSQL_SSL=true` for providers that require TLS
- `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE` (local)
- `JWT_SECRET`
- `GEMINI_API_KEY`
- `HF_MUSICGEN_SPACE_URL` (and optional `HF_API_TOKEN`)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (uploads in production)

## Deploy to Vercel
The repo is Vercel-ready: `server.js` at the project root exports the Express app
and `vercel.json` declares it as a single Vercel Service. Static files in `public/`
are served from Vercel's CDN (Express static is ignored on Vercel).

> Vercel's new import flow auto-detects more than one app in this repo (the root
> Node entry and the `backend/` Express folder). The `services` block in
> `vercel.json` pins everything to one service named `app`, so the import screen
> no longer asks you to configure multiple services. Keep Root Directory as `./`.

1. Create a hosted MySQL database (PlanetScale, Railway, Aiven, etc.) and import
   `unity_beatz_lab.sql`.
2. In **Vercel → Project → Settings → Environment Variables**, add:
   - `MYSQL_URL` (or `DATABASE_URL`) — e.g. `mysql://user:pass@host:3306/db`
   - `MYSQL_SSL=true` if your provider requires TLS
   - `JWT_SECRET` — a long random string
   - `APP_URL` — your deployment URL, e.g. `https://your-app.vercel.app`
   - `GEMINI_API_KEY`, `HF_MUSICGEN_SPACE_URL`, optional `HF_API_TOKEN`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
3. Import the GitHub repo at [vercel.com/new](https://vercel.com/new) and deploy.

> **Uploads on Vercel:** serverless filesystems are ephemeral, so files cannot be
> written to `public/uploads/`. When `VERCEL` is set, uploads are sent to Cloudinary;
> without Cloudinary credentials the upload endpoint returns a clear `503` error.
>
> Vercel Functions accept request bodies up to **4.5 MB** by default. Keep beat
> previews/audio under that size, or enable Vercel's large request body beta before
> uploading full-length tracks.

## Notes
- Locally, uploaded files are stored in `public/uploads/` (ignored by git except `.gitkeep`).
- Payments are currently request/order intent (no mobile money gateway integrated yet).
