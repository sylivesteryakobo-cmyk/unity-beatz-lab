import './env.js';
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { generateLyrics } from './lib/gemini/generateLyrics.js';
import { generateBeat } from './lib/musicgen/generateBeat.js';
import { query, getSingle, initDb } from './lib/db/mysql.js';
import { hashPassword, verifyPassword, createToken, verifyToken, authMiddleware } from './lib/auth.js';
import { sendWelcomeEmail } from './lib/email.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const UPLOAD_DIR = path.join(PUBLIC_DIR, 'uploads');

// Cloudinary is required for persistent uploads on serverless hosts such as Vercel.
const CLOUDINARY = {
  cloud: process.env.CLOUDINARY_CLOUD_NAME,
  key: process.env.CLOUDINARY_API_KEY,
  secret: process.env.CLOUDINARY_API_SECRET,
};
const cloudinaryEnabled = Boolean(CLOUDINARY.cloud && CLOUDINARY.key && CLOUDINARY.secret);
const isServerless = Boolean(process.env.VERCEL);
const useRemoteUploads = cloudinaryEnabled || isServerless;

if (!useRemoteUploads) {
  for (const dir of ['avatars', 'beats', 'mixes', 'covers', 'misc']) {
    fs.mkdirSync(path.join(UPLOAD_DIR, dir), { recursive: true });
  }
}

const app = express();
const PORT = process.env.PORT || 3001;
const APP_URL = process.env.APP_URL || `http://localhost:${PORT}`;

app.use(cors({ origin: APP_URL, credentials: false }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  res.setHeader('X-Powered-By', 'Unity Beatz Lab');
  next();
});

const UPLOAD_FOLDERS = { avatar: 'avatars', cover: 'covers', beat: 'beats', mix: 'mixes', vocal: 'mixes' };

const storage = useRemoteUploads
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination(req, file, cb) {
        const folder = UPLOAD_FOLDERS[req.body?.kind] || UPLOAD_FOLDERS[file.fieldname] || 'misc';
        cb(null, path.join(UPLOAD_DIR, folder));
      },
      filename(req, file, cb) {
        const ext = path.extname(file.originalname || '').toLowerCase() || '.bin';
        cb(null, `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`);
      },
    });

async function uploadToCloudinary(file, kind) {
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `${process.env.CLOUDINARY_FOLDER || 'unity-beatz-lab'}/${kind}`;
  const signature = crypto
    .createHash('sha1')
    .update(`folder=${folder}&timestamp=${timestamp}${CLOUDINARY.secret}`)
    .digest('hex');

  const form = new FormData();
  form.append('file', new Blob([file.buffer], { type: file.mimetype || 'application/octet-stream' }), file.originalname || 'upload');
  form.append('api_key', CLOUDINARY.key);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('signature', signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY.cloud}/auto/upload`, {
    method: 'POST',
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.secure_url) {
    throw new Error(data.error?.message || 'Cloudinary upload failed');
  }
  return data.secure_url;
}

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    const ok = /^(image\/|audio\/|video\/webm)/.test(file.mimetype) || /\.(mp3|wav|ogg|m4a|webm|png|jpg|jpeg|webp)$/i.test(file.originalname || '');
    cb(ok ? null : new Error('Unsupported file type'), ok);
  },
});

app.use(express.static(PUBLIC_DIR, {
  setHeaders(res, filePath) {
    if (filePath.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  },
}));
app.use('/uploads', express.static(path.join(PUBLIC_DIR, 'uploads')));

const safeUser = (u) => {
  if (!u) return null;
  const { password_hash, ...rest } = u;
  return rest;
};
const parseJson = (v, fallback) => {
  if (v == null) return fallback;
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch { return fallback; }
};
const nowIso = () => new Date().toISOString();
const id = () => crypto.randomUUID();
const optionalAuth = (req, _res, next) => {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) req.user = verifyToken(header.slice(7));
  next();
};

async function getUserById(userId) {
  return getSingle(`SELECT id, username, email, avatar_url, cover_url, bio, region, role, is_verified, total_votes_received, songs_created, beats_uploaded, created_at FROM users WHERE id = ?`, [userId]);
}

function mapSongRow(row, includePrivate = false) {
  const song = {
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    genre: row.genre,
    language: row.language,
    keywords: parseJson(row.keywords, []),
    lyrics_chorus: row.lyrics_chorus,
    lyrics_verse: row.lyrics_verse,
    historical_fact: row.historical_fact,
    cover_art_url: row.cover_art_url,
    bpm: row.bpm,
    duration_seconds: row.duration_seconds,
    votes_count: row.votes_count,
    plays_count: row.plays_count,
    comments_count: row.comments_count || 0,
    is_published: Boolean(row.is_published),
    created_at: row.created_at,
    user: { id: row.user_id, username: row.username, avatar_url: row.avatar_url, region: row.region, role: row.role, is_verified: Boolean(row.is_verified) },
  };
  if (includePrivate) {
    song.backing_track_url = row.backing_track_url;
    song.vocal_url = row.vocal_url;
    song.final_mix_url = row.final_mix_url;
  }
  return song;
}

function mapBeatRow(row) {
  return {
    id: row.id,
    producer_id: row.producer_id,
    title: row.title,
    description: row.description,
    genre: row.genre,
    mood: row.mood,
    bpm: row.bpm,
    musical_key: row.musical_key,
    price_tzs: row.price_tzs,
    license_type: row.license_type,
    tags: parseJson(row.tags, []),
    audio_preview_url: row.audio_preview_url,
    cover_art_url: row.cover_art_url,
    plays_count: row.plays_count,
    likes_count: row.likes_count,
    downloads_count: row.downloads_count,
    is_published: Boolean(row.is_published),
    created_at: row.created_at,
    producer: { id: row.producer_id, username: row.username, avatar_url: row.avatar_url, region: row.region, is_verified: Boolean(row.is_verified) },
  };
}

app.get('/api/health', (_req, res) => res.json({ ok: true, name: 'Unity Beatz Lab', time: nowIso() }));

/* Auth */
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password, region, role } = req.body;
    if (!username || !email || !password) return res.status(400).json({ error: 'Username, email, and password are required' });
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
    const existing = await getSingle('SELECT id FROM users WHERE email = ? OR username = ?', [email, username]);
    if (existing) return res.status(409).json({ error: 'Email or username already exists' });
    const userId = id();
    await query(
      'INSERT INTO users (id, username, email, password_hash, region, role) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, username.trim(), email.trim().toLowerCase(), hashPassword(password), region || null, ['artist','producer','both'].includes(role) ? role : 'both']
    );
    const user = await getUserById(userId);
    const token = createToken(user);
    sendWelcomeEmail(user);
    res.status(201).json({ user, token });
  } catch (err) {
    console.error('[auth/register]', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
    const user = await getSingle('SELECT * FROM users WHERE email = ?', [email.trim().toLowerCase()]);
    if (!user || !verifyPassword(password, user.password_hash)) return res.status(401).json({ error: 'Invalid email or password' });
    const token = createToken(user);
    res.json({ user: safeUser(user), token });
  } catch (err) {
    console.error('[auth/login]', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  const user = await getUserById(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

/* Uploads */
app.post('/api/upload', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const kind = UPLOAD_FOLDERS[req.body?.kind] || UPLOAD_FOLDERS[req.file.fieldname] || 'misc';

    if (cloudinaryEnabled) {
      const url = await uploadToCloudinary(req.file, kind);
      return res.json({ url, filename: req.file.originalname, mimetype: req.file.mimetype, size: req.file.size });
    }

    if (isServerless) {
      return res.status(503).json({
        error: 'Uploads need Cloudinary on this host. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.',
      });
    }

    const rel = `/uploads/${path.basename(path.dirname(req.file.path))}/${req.file.filename}`.replace(/\\/g, '/');
    res.json({ url: rel, filename: req.file.filename, mimetype: req.file.mimetype, size: req.file.size });
  } catch (err) {
    console.error('[api/upload]', err.message);
    res.status(500).json({ error: err.message });
  }
});

/* AI generation */
app.post('/api/generate-lyrics', async (req, res) => {
  try {
    const body = req.body;
    if (!body.genre || !body.keywords || !body.language) return res.status(400).json({ error: 'Missing required fields: genre, keywords, language' });
    if (!Array.isArray(body.keywords) || body.keywords.length === 0 || body.keywords.length > 3) return res.status(400).json({ error: 'Select 1–3 keywords' });
    const lyrics = await generateLyrics(body);
    res.json(lyrics);
  } catch (err) {
    console.error('[generate-lyrics]', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/generate-music', async (req, res) => {
  try {
    const body = req.body;
    if (!body.genre) return res.status(400).json({ error: 'Missing required field: genre' });
    const beat = await generateBeat(body);
    res.json(beat);
  } catch (err) {
    console.error('[generate-music]', err.message);
    if (String(err.message).includes('timeout') || String(err.message).includes('abort')) {
      return res.status(503).json({ error: 'Beat studio is warming up. Jaribu tena baada ya sekunde 30.' });
    }
    res.status(500).json({ error: err.message });
  }
});
/* Songs */
app.get('/api/songs', optionalAuth, async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 50);
    const offset = (page - 1) * limit;
    const { genre, q, sort, user_id } = req.query;
    const where = ['s.is_published = TRUE'];
    const params = [];
    if (genre) { where.push('s.genre = ?'); params.push(genre); }
    if (user_id) { where.push('s.user_id = ?'); params.push(user_id); }
    if (q) { where.push('(s.title LIKE ? OR s.lyrics_chorus LIKE ? OR s.lyrics_verse LIKE ? OR u.username LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`); }
    const order = sort === 'new' ? 's.created_at DESC' : sort === 'plays' ? 's.plays_count DESC, s.created_at DESC' : 's.votes_count DESC, s.plays_count DESC, s.created_at DESC';
    const rows = await query(
      `SELECT s.*, u.username, u.avatar_url, u.region, u.role, u.is_verified
       FROM songs s JOIN users u ON s.user_id = u.id
       WHERE ${where.join(' AND ')}
       ORDER BY ${order}
       LIMIT ? OFFSET ?`, [...params, limit, offset]
    );
    const songs = rows.map(r => mapSongRow(r, Boolean(req.user)));
    res.json({ songs, page, limit, has_more: rows.length === limit });
  } catch (err) {
    console.error('[api/songs]', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/songs', authMiddleware, async (req, res) => {
  try {
    const b = req.body;
    if (!b.title || !b.genre || !b.lyrics_chorus || !b.lyrics_verse) return res.status(400).json({ error: 'Missing required song fields' });
    const songId = id();
    await query(
      `INSERT INTO songs (id, user_id, title, genre, language, keywords, lyrics_chorus, lyrics_verse, historical_fact, backing_track_url, vocal_url, final_mix_url, cover_art_url, bpm, duration_seconds, is_published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [songId, req.user.id, b.title, b.genre, b.language || 'sw_en', JSON.stringify(b.keywords || []), b.lyrics_chorus, b.lyrics_verse, b.historical_fact || '', b.backing_track_url || null, b.vocal_url || null, b.final_mix_url || null, b.cover_art_url || null, b.bpm || null, b.duration_seconds || 30, b.is_published ? 1 : 1]
    );
    await query('UPDATE users SET songs_created = songs_created + 1 WHERE id = ?', [req.user.id]);
    const row = await getSingle(`SELECT s.*, u.username, u.avatar_url, u.region, u.role, u.is_verified FROM songs s JOIN users u ON s.user_id=u.id WHERE s.id=?`, [songId]);
    res.status(201).json(mapSongRow(row, true));
  } catch (err) {
    console.error('[api/songs POST]', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/songs/:id', optionalAuth, async (req, res) => {
  try {
    const row = await getSingle(
      `SELECT s.*, u.username, u.avatar_url, u.region, u.role, u.is_verified
       FROM songs s JOIN users u ON s.user_id = u.id
       WHERE s.id = ? AND s.is_published = TRUE`, [req.params.id]
    );
    if (!row) return res.status(404).json({ error: 'Not found' });

    let liked = false; let bookmarked = false;
    if (req.user) {
      const v = await getSingle('SELECT id FROM votes WHERE song_id=? AND user_id=?', [row.id, req.user.id]);
      liked = Boolean(v);
      const bm = await getSingle('SELECT id FROM bookmarks WHERE song_id=? AND user_id=?', [row.id, req.user.id]);
      bookmarked = Boolean(bm);
    }
    const comments = await query(
      `SELECT c.id, c.body, c.created_at, u.username, u.avatar_url FROM comments c JOIN users u ON c.user_id=u.id WHERE c.song_id=? ORDER BY c.created_at DESC LIMIT 30`,
      [row.id]
    );
    const song = mapSongRow(row, Boolean(req.user));
    song.liked = liked; song.bookmarked = bookmarked; song.comments = comments;
    res.json(song);
  } catch (err) {
    console.error('[api/songs/:id]', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/songs/:id/play', optionalAuth, async (req, res) => {
  try {
    const song = await getSingle('SELECT id FROM songs WHERE id=? AND is_published=TRUE', [req.params.id]);
    if (!song) return res.status(404).json({ error: 'Not found' });
    await query('INSERT INTO plays (id, song_id, user_id) VALUES (?, ?, ?)', [id(), req.params.id, req.user?.id || null]);
    await query('UPDATE songs SET plays_count = plays_count + 1 WHERE id=?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/vote', authMiddleware, async (req, res) => {
  try {
    const { song_id } = req.body;
    if (!song_id) return res.status(400).json({ error: 'song_id required' });
    const existing = await getSingle('SELECT id FROM votes WHERE song_id = ? AND user_id = ?', [song_id, req.user.id]);
    if (existing) {
      await query('DELETE FROM votes WHERE id=?', [existing.id]);
      await query('UPDATE songs SET votes_count = GREATEST(votes_count - 1, 0) WHERE id = ?', [song_id]);
      await query('UPDATE users SET total_votes_received = GREATEST(total_votes_received - 1, 0) WHERE id = (SELECT user_id FROM songs WHERE id = ?)', [song_id]);
      return res.json({ voted: false });
    }
    await query('INSERT INTO votes (id, song_id, user_id) VALUES (?, ?, ?)', [id(), song_id, req.user.id]);
    await query('UPDATE songs SET votes_count = votes_count + 1 WHERE id = ?', [song_id]);
    await query('UPDATE users SET total_votes_received = total_votes_received + 1 WHERE id = (SELECT user_id FROM songs WHERE id = ?)', [song_id]);
    res.json({ voted: true });
  } catch (err) {
    console.error('[api/vote]', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/songs/:id/comments', authMiddleware, async (req, res) => {
  try {
    const body = (req.body.body || '').trim();
    if (!body) return res.status(400).json({ error: 'Comment required' });
    if (body.length > 500) return res.status(400).json({ error: 'Comment too long' });
    const song = await getSingle('SELECT id, user_id, title FROM songs WHERE id=?', [req.params.id]);
    if (!song) return res.status(404).json({ error: 'Song not found' });
    const commentId = id();
    await query('INSERT INTO comments (id, song_id, user_id, body) VALUES (?, ?, ?, ?)', [commentId, song.id, req.user.id, body]);
    await query('UPDATE songs SET comments_count = comments_count + 1 WHERE id=?', [song.id]);
    if (song.user_id !== req.user.id) {
      await query('INSERT INTO notifications (id, user_id, type, message, link) VALUES (?, ?, ?, ?, ?)', [id(), song.user_id, 'comment', `${req.user.username} commented on "${song.title}"`, `/song.html?id=${song.id}`]);
    }
    const c = await getSingle('SELECT c.id, c.body, c.created_at, u.username, u.avatar_url FROM comments c JOIN users u ON c.user_id=u.id WHERE c.id=?', [commentId]);
    res.status(201).json(c);
  } catch (err) { res.status(500).json({ error: err.message }); }
});
/* Beats marketplace */
app.get('/api/beats', optionalAuth, async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 50);
    const offset = (page - 1) * limit;
    const { genre, q, sort, producer_id, max_price } = req.query;
    const where = ['b.is_published = TRUE'];
    const params = [];
    if (genre) { where.push('b.genre = ?'); params.push(genre); }
    if (producer_id) { where.push('b.producer_id = ?'); params.push(producer_id); }
    if (max_price) { where.push('b.price_tzs <= ?'); params.push(parseInt(max_price)); }
    if (q) { where.push('(b.title LIKE ? OR b.description LIKE ? OR u.username LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
    const order = sort === 'new' ? 'b.created_at DESC' : sort === 'plays' ? 'b.plays_count DESC' : sort === 'price_low' ? 'b.price_tzs ASC' : 'b.likes_count DESC, b.plays_count DESC, b.created_at DESC';
    const rows = await query(
      `SELECT b.*, u.username, u.avatar_url, u.region, u.is_verified
       FROM beats b JOIN users u ON b.producer_id=u.id
       WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`, [...params, limit, offset]
    );
    let likedIds = new Set();
    if (req.user && rows.length) {
      const ids = rows.map(r => r.id);
      const likes = await query(`SELECT beat_id FROM beat_likes WHERE user_id=? AND beat_id IN (${ids.map(()=>'?').join(',')})`, [req.user.id, ...ids]);
      likedIds = new Set(likes.map(l => l.beat_id));
    }
    const beats = rows.map(r => ({ ...mapBeatRow(r), liked: likedIds.has(r.id) }));
    res.json({ beats, page, limit, has_more: rows.length === limit });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/beats', authMiddleware, async (req, res) => {
  try {
    const b = req.body;
    if (!b.title || !b.genre || !b.audio_preview_url) return res.status(400).json({ error: 'title, genre, and audio_preview_url are required' });
    const beatId = id();
    await query(
      `INSERT INTO beats (id, producer_id, title, description, genre, mood, bpm, musical_key, price_tzs, license_type, tags, audio_preview_url, audio_master_url, cover_art_url, is_published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [beatId, req.user.id, b.title, b.description || '', b.genre, b.mood || null, b.bpm || null, b.musical_key || null, parseInt(b.price_tzs || 0), b.license_type || 'free', JSON.stringify(b.tags || []), b.audio_preview_url, b.audio_master_url || null, b.cover_art_url || null]
    );
    await query('UPDATE users SET beats_uploaded = beats_uploaded + 1 WHERE id=?', [req.user.id]);
    const row = await getSingle(`SELECT b.*, u.username, u.avatar_url, u.region, u.is_verified FROM beats b JOIN users u ON b.producer_id=u.id WHERE b.id=?`, [beatId]);
    res.status(201).json(mapBeatRow(row));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/beats/:id', optionalAuth, async (req, res) => {
  try {
    const row = await getSingle(`SELECT b.*, u.username, u.avatar_url, u.region, u.is_verified FROM beats b JOIN users u ON b.producer_id=u.id WHERE b.id=?`, [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Not found' });
    let liked = false;
    if (req.user) liked = Boolean(await getSingle('SELECT id FROM beat_likes WHERE beat_id=? AND user_id=?', [row.id, req.user.id]));
    res.json({ ...mapBeatRow(row), liked });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/beats/:id/like', authMiddleware, async (req, res) => {
  try {
    const beat = await getSingle('SELECT id FROM beats WHERE id=?', [req.params.id]);
    if (!beat) return res.status(404).json({ error: 'Not found' });
    const existing = await getSingle('SELECT id FROM beat_likes WHERE beat_id=? AND user_id=?', [req.params.id, req.user.id]);
    if (existing) {
      await query('DELETE FROM beat_likes WHERE id=?', [existing.id]);
      await query('UPDATE beats SET likes_count = GREATEST(likes_count-1,0) WHERE id=?', [req.params.id]);
      return res.json({ liked: false });
    }
    await query('INSERT INTO beat_likes (id, beat_id, user_id) VALUES (?, ?, ?)', [id(), req.params.id, req.user.id]);
    await query('UPDATE beats SET likes_count = likes_count + 1 WHERE id=?', [req.params.id]);
    res.json({ liked: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/beats/:id/play', optionalAuth, async (req, res) => {
  try {
    const beat = await getSingle('SELECT id FROM beats WHERE id=?', [req.params.id]);
    if (!beat) return res.status(404).json({ error: 'Not found' });
    await query('INSERT INTO plays (id, beat_id, user_id) VALUES (?, ?, ?)', [id(), req.params.id, req.user?.id || null]);
    await query('UPDATE beats SET plays_count = plays_count + 1 WHERE id=?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* Bookmarks */
app.post('/api/bookmarks', authMiddleware, async (req, res) => {
  try {
    const { song_id, beat_id } = req.body;
    if (!song_id && !beat_id) return res.status(400).json({ error: 'song_id or beat_id required' });
    if (song_id) {
      const ex = await getSingle('SELECT id FROM bookmarks WHERE user_id=? AND song_id=?', [req.user.id, song_id]);
      if (ex) { await query('DELETE FROM bookmarks WHERE id=?', [ex.id]); return res.json({ bookmarked: false }); }
      await query('INSERT INTO bookmarks (id, user_id, song_id) VALUES (?, ?, ?)', [id(), req.user.id, song_id]);
      return res.json({ bookmarked: true });
    }
    const ex = await getSingle('SELECT id FROM bookmarks WHERE user_id=? AND beat_id=?', [req.user.id, beat_id]);
    if (ex) { await query('DELETE FROM bookmarks WHERE id=?', [ex.id]); return res.json({ bookmarked: false }); }
    await query('INSERT INTO bookmarks (id, user_id, beat_id) VALUES (?, ?, ?)', [id(), req.user.id, beat_id]);
    res.json({ bookmarked: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/me/bookmarks', authMiddleware, async (req, res) => {
  try {
    const songs = await query(
      `SELECT s.*, u.username, u.avatar_url, u.region, u.role, u.is_verified
       FROM bookmarks b JOIN songs s ON b.song_id=s.id JOIN users u ON s.user_id=u.id
       WHERE b.user_id=? AND b.song_id IS NOT NULL ORDER BY b.created_at DESC LIMIT 50`, [req.user.id]
    );
    const beats = await query(
      `SELECT bt.*, u.username, u.avatar_url, u.region, u.is_verified
       FROM bookmarks b JOIN beats bt ON b.beat_id=bt.id JOIN users u ON bt.producer_id=u.id
       WHERE b.user_id=? AND b.beat_id IS NOT NULL ORDER BY b.created_at DESC LIMIT 50`, [req.user.id]
    );
    res.json({ songs: songs.map(s => mapSongRow(s, true)), beats: beats.map(mapBeatRow) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});
/* Challenges & discovery */
app.get('/api/challenges', async (_req, res) => {
  try {
    const rows = await query(`SELECT c.*, 
      (SELECT COUNT(*) FROM challenge_submissions cs WHERE cs.challenge_id=c.id) AS submissions_count
      FROM challenges c ORDER BY c.starts_at DESC LIMIT 20`);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/challenges/:id', async (req, res) => {
  try {
    const challenge = await getSingle('SELECT * FROM challenges WHERE id=?', [req.params.id]);
    if (!challenge) return res.status(404).json({ error: 'Not found' });
    const submissions = await query(
      `SELECT cs.id, cs.created_at, s.id as song_id, s.title, s.genre, s.cover_art_url, s.votes_count, s.plays_count, u.username
       FROM challenge_submissions cs JOIN songs s ON cs.song_id=s.id JOIN users u ON cs.user_id=u.id
       WHERE cs.challenge_id=? ORDER BY s.votes_count DESC, cs.created_at DESC LIMIT 50`, [req.params.id]
    );
    res.json({ ...challenge, submissions });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/challenges/:id/submit', authMiddleware, async (req, res) => {
  try {
    const { song_id } = req.body;
    const challenge = await getSingle('SELECT id FROM challenges WHERE id=?', [req.params.id]);
    if (!challenge) return res.status(404).json({ error: 'Challenge not found' });
    const song = await getSingle('SELECT id, user_id FROM songs WHERE id=?', [song_id]);
    if (!song || song.user_id !== req.user.id) return res.status(400).json({ error: 'Invalid song' });
    const exists = await getSingle('SELECT id FROM challenge_submissions WHERE challenge_id=? AND song_id=?', [req.params.id, song_id]);
    if (exists) return res.status(409).json({ error: 'Song already submitted' });
    await query('INSERT INTO challenge_submissions (id, challenge_id, song_id, user_id) VALUES (?, ?, ?, ?)', [id(), req.params.id, song_id, req.user.id]);
    res.status(201).json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/feed/home', optionalAuth, async (req, res) => {
  try {
    const trendingSongs = await query(
      `SELECT s.*, u.username, u.avatar_url, u.region, u.role, u.is_verified FROM songs s JOIN users u ON s.user_id=u.id
       WHERE s.is_published=TRUE ORDER BY s.votes_count DESC, s.plays_count DESC, s.created_at DESC LIMIT 6`);
    const latestSongs = await query(
      `SELECT s.*, u.username, u.avatar_url, u.region, u.role, u.is_verified FROM songs s JOIN users u ON s.user_id=u.id
       WHERE s.is_published=TRUE ORDER BY s.created_at DESC LIMIT 6`);
    const topBeats = await query(
      `SELECT b.*, u.username, u.avatar_url, u.region, u.is_verified FROM beats b JOIN users u ON b.producer_id=u.id
       WHERE b.is_published=TRUE ORDER BY b.likes_count DESC, b.plays_count DESC, b.created_at DESC LIMIT 6`);
    const challenges = await query(`SELECT *, (SELECT COUNT(*) FROM challenge_submissions cs WHERE cs.challenge_id=challenges.id) as submissions_count FROM challenges ORDER BY starts_at DESC LIMIT 2`);
    const stats = await getSingle(`SELECT (SELECT COUNT(*) FROM users) as creators, (SELECT COUNT(*) FROM songs WHERE is_published=TRUE) as songs, (SELECT COUNT(*) FROM beats WHERE is_published=TRUE) as beats, (SELECT COUNT(*) FROM plays) as plays`);
    res.json({
      stats,
      trending_songs: trendingSongs.map(r => mapSongRow(r, Boolean(req.user))),
      latest_songs: latestSongs.map(r => mapSongRow(r, Boolean(req.user))),
      top_beats: topBeats.map(mapBeatRow),
      challenges,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* Users */
app.get('/api/users/:id', optionalAuth, async (req, res) => {
  try {
    const user = await getSingle(`SELECT id, username, avatar_url, cover_url, bio, region, role, is_verified, total_votes_received, songs_created, beats_uploaded, created_at FROM users WHERE id=?`, [req.params.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const songs = await query(`SELECT s.*, u.username, u.avatar_url, u.region, u.role, u.is_verified FROM songs s JOIN users u ON s.user_id=u.id WHERE s.user_id=? AND s.is_published=TRUE ORDER BY s.created_at DESC LIMIT 20`, [req.params.id]);
    const beats = await query(`SELECT b.*, u.username, u.avatar_url, u.region, u.is_verified FROM beats b JOIN users u ON b.producer_id=u.id WHERE b.producer_id=? AND b.is_published=TRUE ORDER BY b.created_at DESC LIMIT 20`, [req.params.id]);
    res.json({ ...user, songs: songs.map(s => mapSongRow(s, Boolean(req.user))), beats: beats.map(mapBeatRow) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/users', async (req, res) => {
  try {
    const q = req.query.q;
    const userId = req.query.id;
    if (userId) {
      const user = await getUserById(userId);
      if (!user) return res.status(404).json({ error: 'User not found' });
      return res.json(user);
    }
    if (q) {
      const users = await query(`SELECT id, username, avatar_url, region, role, total_votes_received, songs_created, beats_uploaded FROM users WHERE username LIKE ? ORDER BY total_votes_received DESC LIMIT 20`, [`%${q}%`]);
      return res.json(users);
    }
    const users = await query(
      'SELECT id, username, avatar_url, region, role, total_votes_received, songs_created, beats_uploaded FROM users ORDER BY total_votes_received DESC, songs_created DESC LIMIT 50'
    );
    res.json(users);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

async function updateMe(req, res) {
  try {
    const allowed = ['username', 'avatar_url', 'cover_url', 'bio', 'region', 'role'];
    const set = []; const params = [];
    for (const k of allowed) if (req.body[k] !== undefined) { set.push(`${k}=?`); params.push(req.body[k]); }
    if (!set.length) return res.status(400).json({ error: 'No valid fields to update' });
    params.push(req.user.id);
    await query(`UPDATE users SET ${set.join(', ')} WHERE id=?`, params);
    res.json(await getUserById(req.user.id));
  } catch (err) { res.status(500).json({ error: err.message }); }
}
app.patch('/api/users/me', authMiddleware, updateMe);
app.patch('/api/users', authMiddleware, updateMe);

/* Notifications */
app.get('/api/me/notifications', authMiddleware, async (req, res) => {
  try {
    const rows = await query('SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 30', [req.user.id]);
    await query('UPDATE notifications SET is_read=1 WHERE user_id=? AND is_read=0', [req.user.id]);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* AI helper: hook enhancer */
app.post('/api/ai/enhance-hook', async (req, res) => {
  try {
    const { text, genre, language } = req.body;
    if (!text) return res.status(400).json({ error: 'text required' });
    const promptReq = { genre: genre || 'bongo_flava', language: language || 'sw_en', keywords: (String(text).split(/\s+/).slice(0,3)) , mood: 'catchy' };
    // reuse lyrics generator for a quick hook suggestion
    const out = await generateLyrics(promptReq);
    res.json({ hook: out.chorus, title: out.suggested_title });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* Search */
app.get('/api/search', optionalAuth, async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return res.json({ songs: [], beats: [], users: [] });
    const songs = await query(`SELECT s.*, u.username,u.avatar_url,u.region,u.role,u.is_verified FROM songs s JOIN users u ON s.user_id=u.id WHERE s.is_published=TRUE AND (s.title LIKE ? OR u.username LIKE ?) ORDER BY s.votes_count DESC LIMIT 10`, [`%${q}%`,`%${q}%`]);
    const beats = await query(`SELECT b.*, u.username,u.avatar_url,u.region,u.is_verified FROM beats b JOIN users u ON b.producer_id=u.id WHERE b.is_published=TRUE AND (b.title LIKE ? OR b.description LIKE ? OR u.username LIKE ?) ORDER BY b.likes_count DESC LIMIT 10`, [`%${q}%`,`%${q}%`,`%${q}%`]);
    const users = await query(`SELECT id,username,avatar_url,region,role,total_votes_received,songs_created,beats_uploaded FROM users WHERE username LIKE ? LIMIT 10`, [`%${q}%`]);
    res.json({ songs: songs.map(s=>mapSongRow(s, Boolean(req.user))), beats: beats.map(mapBeatRow), users });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/meta', (_req, res) => {
  res.json({
    name: 'Unity Beatz Lab',
    tagline: "Tanzania's AI Music Creation & Beat Marketplace",
    genres: [
      { id: 'bongo_flava', label: 'Bongo Flava' },
      { id: 'singeli', label: 'Singeli' },
      { id: 'taarab', label: 'Taarab' },
      { id: 'afrobeat', label: 'Afrobeat' },
      { id: 'hip_hop_swa', label: 'Hip-Hop Swahili' },
      { id: 'amapiano', label: 'Amapiano' },
    ],
  });
});

app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found' });
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.use((err, _req, res, _next) => {
  console.error('[server]', err);
  res.status(500).json({ error: err.message || 'Server error' });
});

export default app;

// Vercel (and other serverless platforms) import the app instead of listening.
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Unity Beatz Lab running on ${APP_URL}`);
  });
}




