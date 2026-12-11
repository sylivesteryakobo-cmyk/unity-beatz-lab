/* ============================================================
   Unity Beatz Lab — Shared Application Code
   ============================================================ */

const APP_NAME = 'Unity Beatz Lab';
const APP_TAGLINE = 'Sauti ya Umoja. Nguvu ya Ubunifu.';
const APP_DESCRIPTION = 'Tanzania music creation platform for AI songs, beats, and creator growth.';

const GENRE_LABELS = {
  bongo_flava: 'Bongo Flava',
  singeli: 'Singeli',
  taarab: 'Taarab',
  afrobeat: 'Afrobeat',
  hip_hop_swa: 'Hip-Hop Swahili',
  amapiano: 'Amapiano',
};

const GENRE_EMOJI = {
  bongo_flava: '🎶',
  singeli: '⚡',
  taarab: '🌙',
  afrobeat: '🥁',
  hip_hop_swa: '🎤',
  amapiano: '🪘',
};

const GENRE_DESC = {
  bongo_flava: 'Melodic Tanzanian pop with urban bounce',
  singeli: 'Fast Dar street energy for dance floors',
  taarab: 'Coastal Swahili soul and romance',
  afrobeat: 'Groovy African rhythm and horns',
  hip_hop_swa: 'Swahili bars with modern punch',
  amapiano: 'Log drum vibes with smooth bounce',
};

const GENRE_BPM = { bongo_flava: 95, singeli: 180, taarab: 75, afrobeat: 105, hip_hop_swa: 88, amapiano: 112 };

const UNITY_KEYWORDS = [
  'Muungano', 'Amani', 'Uhuru', 'Umoja', 'Tanzania', 'Zanzibar', 'Tanganyika', 'Bahari',
  'Kilimanjaro', 'Serengeti', 'Elimu', 'Maendeleo', 'Nguvu', 'Pamoja', 'Vijana', 'Mataifa',
  'Utamaduni', 'Sanaa', 'Historia', 'Upendo', 'Kazi', 'Tumaini', 'Fursa', 'Ubunifu'
];

const SWAHILI_PROVERBS = [
  'Umoja ni nguvu, utengano ni udhaifu.',
  'Haraka haraka haina baraka.',
  'Haba na haba hujaza kibaba.',
  'Mtaka cha mvunguni sharti ainame.',
  'Asiyefunzwa na mamaye hufunzwa na ulimwengu.',
  'Kila ndege huruka kwa mbawa zake.'
];

const API_BASE = window.location.origin;
const TOKEN_KEY = 'ubl_token';
const USER_KEY = 'ubl_user';
const LEGACY_TOKEN = 'token';
const LEGACY_USER = 'user';

function getToken() { return localStorage.getItem(TOKEN_KEY) || localStorage.getItem(LEGACY_TOKEN); }
function setToken(token) {
  if (token) { localStorage.setItem(TOKEN_KEY, token); localStorage.setItem(LEGACY_TOKEN, token); }
  else { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(LEGACY_TOKEN); }
}
function getCurrentUser() {
  const stored = localStorage.getItem(USER_KEY) || localStorage.getItem(LEGACY_USER);
  try { return stored ? JSON.parse(stored) : null; } catch { return null; }
}
function setCurrentUser(user) {
  if (user) { localStorage.setItem(USER_KEY, JSON.stringify(user)); localStorage.setItem(LEGACY_USER, JSON.stringify(user)); }
  else { localStorage.removeItem(USER_KEY); localStorage.removeItem(LEGACY_USER); }
}
function authHeaders(json = true) {
  const token = getToken();
  const h = {};
  if (json) h['Content-Type'] = 'application/json';
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
}
async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}/api${path}`, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
async function apiPost(path, body, authenticated = false) {
  return apiFetch(path, { method: 'POST', headers: authenticated ? authHeaders(true) : { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}
async function apiGet(path, authenticated = false) {
  return apiFetch(path, { headers: authenticated ? authHeaders(false) : {} });
}
async function apiPatch(path, body, authenticated = false) {
  return apiFetch(path, { method: 'PATCH', headers: authenticated ? authHeaders(true) : { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}
async function apiUpload(file, kind = 'misc', authenticated = true) {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('kind', kind);
  const headers = {};
  const token = getToken();
  if (authenticated && token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}/api/upload`, { method: 'POST', headers, body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Upload failed');
  return data;
}

function toast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) { container = document.createElement('div'); container.id = 'toast-container'; container.className = 'toast-container'; document.body.appendChild(container); }
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.3s'; setTimeout(() => el.remove(), 300); }, 3000);
}
function formatDate(dateString) { const d = new Date(dateString); return isNaN(d) ? '' : d.toLocaleDateString('sw-TZ', { year: 'numeric', month: 'short', day: 'numeric' }); }
function formatNumber(n) { return new Intl.NumberFormat('en-TZ').format(Number(n || 0)); }
function formatTZS(n) { const v = Number(n || 0); return v <= 0 ? 'Bure' : `TZS ${formatNumber(v)}`; }
function formatDuration(seconds) { const s = Math.max(0, Math.floor(seconds || 0)); const m = Math.floor(s / 60); const r = s % 60; return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`; }
function truncate(str, max) { if (!str) return ''; return str.length > max ? str.slice(0, max) + '...' : str; }
function randomProverb() { return SWAHILI_PROVERBS[Math.floor(Math.random() * SWAHILI_PROVERBS.length)]; }
function escapeHtml(str = '') { return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }
function qs(sel, root = document) { return root.querySelector(sel); }
function qsa(sel, root = document) { return [...root.querySelectorAll(sel)]; }

async function requireAuth() {
  const token = getToken();
  if (!token) return null;
  const cached = getCurrentUser();
  try {
    const me = await apiGet('/auth/me', true);
    setCurrentUser(me);
    return me;
  } catch {
    if (cached && token) return cached;
    setToken(null); setCurrentUser(null); return null;
  }
}

function logout() { setToken(null); setCurrentUser(null); window.location.href = '/'; }

/* ------------------------------------------------------------
   Site shell (injected on every page)
   ------------------------------------------------------------ */

const NAV_ITEMS = [
  { href: '/explore.html', label: 'Explore' },
  { href: '/beats.html', label: 'Beats' },
  { href: '/challenges.html', label: 'Challenges' },
  { href: '/leaderboard.html', label: 'Leaderboard' },
  { href: '/create.html', label: 'Create', pill: true },
];

const FOOTER_LINKS = [
  { href: '/explore.html', label: 'Explore songs' },
  { href: '/beats.html', label: 'Beat marketplace' },
  { href: '/challenges.html', label: 'Creator challenges' },
  { href: '/leaderboard.html', label: 'Leaderboard' },
];

function isActivePath(href) {
  const path = window.location.pathname.replace(/\/index\.html$/, '/');
  if (href === '/') return path === '/';
  return path === href || path.endsWith(href.replace(/^\//, ''));
}

function renderSiteHeader() {
  const host = document.getElementById('site-header');
  if (!host) return;
  const user = getCurrentUser();
  const guestStyle = user ? 'display:none' : '';
  const userStyle = user ? '' : 'display:none';

  const links = NAV_ITEMS.map(item => {
    const active = isActivePath(item.href);
    const cls = `nav-link${item.pill ? ' nav-pill' : ''}`;
    return `<a href="${item.href}" class="${cls}"${active ? ' aria-current="page"' : ''}>${item.label}</a>`;
  }).join('');

  const mobileLinks = NAV_ITEMS.map(item => {
    const active = isActivePath(item.href);
    return `<a href="${item.href}"${active ? ' aria-current="page"' : ''} class="${item.pill ? 'nav-pill' : ''}">${item.label}</a>`;
  }).join('');

  host.innerHTML = `
    <a class="skip-link" href="#main">Skip to content</a>
    <nav class="navbar" aria-label="Main navigation">
      <div class="navbar-inner">
        <a href="/" class="nav-logo brand-mark" aria-label="Unity Beatz Lab home">
          <span class="brand-glyph" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
          <span class="brand-word">Unity <em>Beatz</em> Lab</span>
        </a>
        <div class="nav-links">
          ${links}
          <a href="/upload-beat.html" class="nav-link"${isActivePath('/upload-beat.html') ? ' aria-current="page"' : ''}>Sell beat</a>
          <span id="navUserBadge" class="pill green nav-badge" style="${userStyle}">${user ? `@${escapeHtml(user.username || 'creator')}` : ''}</span>
          <a href="/profile.html" class="nav-link" id="navProfile" data-auth="user" style="${userStyle}">Profile</a>
          <a href="/login.html" class="nav-link" id="navLogin" data-auth="guest" style="${guestStyle}">Login</a>
          <a href="/register.html" class="nav-link nav-pill" id="navRegister" data-auth="guest" style="${guestStyle}">Join free</a>
          <button type="button" id="navLogout" data-auth="user" class="nav-link nav-logout" style="${userStyle}">Logout</button>
        </div>
        <button type="button" class="nav-mobile-toggle" id="mobileToggle" aria-label="Open menu" aria-controls="mobileMenu" aria-expanded="false">
          <span></span><span></span><span></span>
        </button>
      </div>
      <div class="nav-mobile-menu" id="mobileMenu">
        ${mobileLinks}
        <a href="/upload-beat.html"${isActivePath('/upload-beat.html') ? ' aria-current="page"' : ''}>Sell a beat</a>
        <div class="nav-mobile-divider"></div>
        <a href="/profile.html" id="mobileNavProfile" data-auth="user" style="${userStyle}">Profile</a>
        <a href="/login.html" id="mobileNavLogin" data-auth="guest" style="${guestStyle}">Login</a>
        <a href="/register.html" id="mobileNavRegister" data-auth="guest" style="${guestStyle}">Join free</a>
        <button type="button" id="mobileNavLogout" data-auth="user" style="${userStyle}">Logout</button>
      </div>
    </nav>`;
}

function renderSiteFooter() {
  const host = document.getElementById('site-footer');
  if (!host) return;
  host.innerHTML = `
    <footer class="footer">
      <div class="footer-inner">
        <div class="footer-brand">
          <a href="/" class="brand-mark" aria-label="Unity Beatz Lab home">
            <span class="brand-glyph" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
            <span class="brand-word">Unity <em>Beatz</em> Lab</span>
          </a>
          <p class="footer-text">Sauti ya Umoja. Nguvu ya Ubunifu. A home for Tanzanian artists, producers and the next generation of sound.</p>
          <div class="footer-tech" style="margin-top:14px"><span>Dar es Salaam</span><span>·</span><span>Zanzibar</span><span>·</span><span>Built for creators</span></div>
        </div>
        <div class="footer-col">
          <h4>Discover</h4>
          <div class="footer-links">
            ${FOOTER_LINKS.map(l => `<a href="${l.href}">${l.label}</a>`).join('')}
          </div>
        </div>
        <div class="footer-col">
          <h4>Create</h4>
          <div class="footer-links">
            <a href="/create.html">AI song studio</a>
            <a href="/upload-beat.html">Sell a beat</a>
            <a href="/register.html">Join the lab</a>
            <a href="/login.html">Sign in</a>
          </div>
        </div>
      </div>
      <div class="footer-bottom">
        <div class="footer-bottom-inner">
          <span>© ${new Date().getFullYear()} Unity Beatz Lab. All rights reserved.</span>
          <span class="footer-status">Studio online</span>
        </div>
      </div>
    </footer>`;
}

/* ------------------------------------------------------------
   Shared UI components
   ------------------------------------------------------------ */

function coverMarkup(url, title, genre, extraClass = '') {
  if (url) {
    return `<img class="card-cover ${extraClass}" src="${escapeHtml(url)}" alt="${escapeHtml(title || 'Cover art')}" loading="lazy" decoding="async">`;
  }
  return `<div class="card-cover cover-art-fallback ${extraClass}" aria-hidden="true"><span>${GENRE_EMOJI[genre] || '🎵'}</span></div>`;
}

function emptyState(icon, title, text = '', action = '') {
  return `<div class="empty">
    <span class="empty-icon" aria-hidden="true">${icon}</span>
    <strong>${escapeHtml(title)}</strong>
    ${text ? `<span>${escapeHtml(text)}</span>` : ''}
    ${action ? `<div style="margin-top:14px">${action}</div>` : ''}
  </div>`;
}

function songCardHTML(song, opts = {}) {
  const id = encodeURIComponent(song.id);
  const title = escapeHtml(song.title || 'Untitled song');
  const creator = escapeHtml(song.user?.username || 'creator');
  const genre = GENRE_LABELS[song.genre] || song.genre || 'Song';
  return `<article class="panel song-card">
    <a class="card-media" href="/song.html?id=${id}" aria-label="Open ${title}">
      ${coverMarkup(song.cover_art_url, song.title, song.genre)}
      <span class="card-badge">${escapeHtml(genre)}</span>
      <span class="card-play" aria-hidden="true">▶</span>
    </a>
    <div class="card-body">
      <div class="card-top">
        <div class="min-w-0">
          <h3 class="card-title"><a href="/song.html?id=${id}">${title}</a></h3>
          <p class="card-sub">by <b>${creator}</b>${song.created_at ? ` · ${formatDate(song.created_at)}` : ''}</p>
        </div>
      </div>
      <div class="card-stats">
        <span title="Votes">▲ ${formatNumber(song.votes_count || 0)}</span>
        <span title="Plays">▶ ${formatNumber(song.plays_count || 0)}</span>
        <span title="Comments">💬 ${formatNumber(song.comments_count || 0)}</span>
      </div>
      <div class="card-actions">
        <a class="btn-primary btn-sm" href="/song.html?id=${id}">Listen</a>
        <button type="button" class="btn-secondary btn-sm" data-share-song="${escapeHtml(song.id)}" data-title="${title}">Share</button>
      </div>
    </div>
  </article>`;
}

function beatCardHTML(beat, opts = {}) {
  const id = encodeURIComponent(beat.id);
  const title = escapeHtml(beat.title || 'Untitled beat');
  const producer = escapeHtml(beat.producer?.username || 'producer');
  const genre = GENRE_LABELS[beat.genre] || beat.genre || 'Beat';
  const liked = Boolean(beat.liked);
  return `<article class="panel beat-card">
    <a class="card-media" href="/beat.html?id=${id}" aria-label="Open ${title}">
      ${coverMarkup(beat.cover_art_url, beat.title, beat.genre)}
      <span class="card-price">${escapeHtml(formatTZS(beat.price_tzs))}</span>
      <span class="card-play" aria-hidden="true">▶</span>
    </a>
    <div class="card-body">
      <div class="card-top">
        <div class="min-w-0">
          <h3 class="card-title"><a href="/beat.html?id=${id}">${title}</a></h3>
          <p class="card-sub">prod. <b>${producer}</b>${beat.bpm ? ` · ${beat.bpm} BPM` : ''}</p>
        </div>
      </div>
      <div class="meta">
        <span class="pill">${escapeHtml(genre)}</span>
        ${beat.mood ? `<span class="pill">${escapeHtml(beat.mood)}</span>` : ''}
        <span class="pill green">${escapeHtml(beat.license_type || 'free')}</span>
      </div>
      ${opts.showDesc && beat.description ? `<p class="card-desc">${escapeHtml(truncate(beat.description, 92))}</p>` : ''}
      <div class="card-stats">
        <span title="Likes">♥ ${formatNumber(beat.likes_count || 0)}</span>
        <span title="Plays">▶ ${formatNumber(beat.plays_count || 0)}</span>
      </div>
      <div class="card-actions">
        <a class="btn-primary btn-sm" href="/beat.html?id=${id}">Listen / Get</a>
        <button type="button" class="btn-secondary btn-sm" data-like-beat="${escapeHtml(beat.id)}" aria-pressed="${liked}">${liked ? '♥ Liked' : '♡ Like'}</button>
      </div>
    </div>
  </article>`;
}

function challengeCardHTML(ch) {
  const id = encodeURIComponent(ch.id);
  const end = new Date(ch.ends_at);
  const days = Math.ceil((end - new Date()) / (1000 * 60 * 60 * 24));
  const deadline = Number.isFinite(days) ? (days > 0 ? `${days} days left` : 'Ended') : 'Open';
  return `<article class="panel challenge-card">
    <div class="row-between">
      <span class="pill gold">Challenge</span>
      <span class="pill">${deadline}</span>
    </div>
    <h3 class="card-title"><a href="/challenge.html?id=${id}">${escapeHtml(ch.title || 'Creator challenge')}</a></h3>
    <p class="card-desc">${escapeHtml(truncate(ch.description || '', 170))}</p>
    <div class="meta">
      <span class="pill green">${escapeHtml(ch.theme || 'Open theme')}</span>
      ${ch.genre ? `<span class="pill">${escapeHtml(GENRE_LABELS[ch.genre] || ch.genre)}</span>` : ''}
      <span class="pill">${formatNumber(ch.submissions_count || 0)} entries</span>
    </div>
    ${ch.prize ? `<div class="notice"><strong>Prize:</strong> ${escapeHtml(ch.prize)}</div>` : ''}
    <div class="card-actions">
      <a class="btn-secondary btn-sm" href="/challenge.html?id=${id}">View details</a>
      <a class="btn-primary btn-sm" href="/create.html?challenge=${id}">Join now</a>
    </div>
  </article>`;
}

/* Delegated actions for dynamically rendered cards */
document.addEventListener('click', (event) => {
  const shareBtn = event.target.closest('[data-share-song]');
  if (shareBtn) {
    shareLink(shareBtn.getAttribute('data-title') || APP_NAME, `${location.origin}/song.html?id=${shareBtn.getAttribute('data-share-song')}`);
    return;
  }

  const likeBtn = event.target.closest('[data-like-beat]');
  if (likeBtn) {
    if (!getToken()) { toast('Ingia kwanza ili kupenda beat', 'error'); return; }
    const beatId = likeBtn.getAttribute('data-like-beat');
    likeBtn.disabled = true;
    apiPost(`/beats/${encodeURIComponent(beatId)}/like`, {}, true)
      .then((r) => {
        likeBtn.textContent = r.liked ? '♥ Liked' : '♡ Like';
        likeBtn.setAttribute('aria-pressed', String(Boolean(r.liked)));
        toast(r.liked ? 'Umeipenda beat' : 'Umeondoa like');
      })
      .catch((e) => toast(e.message, 'error'))
      .finally(() => { likeBtn.disabled = false; });
  }
});

/* ------------------------------------------------------------
   Navigation / page helpers
   ------------------------------------------------------------ */

function initNav() {
  const user = getCurrentUser();
  const isAuthed = Boolean(user);

  document.querySelectorAll('[data-auth="guest"]').forEach((el) => { el.style.display = isAuthed ? 'none' : ''; });
  document.querySelectorAll('[data-auth="user"]').forEach((el) => { el.style.display = isAuthed ? '' : 'none'; });

  const badge = document.getElementById('navUserBadge');
  if (badge) {
    badge.style.display = isAuthed ? 'inline-flex' : 'none';
    badge.textContent = user ? `@${user.username || 'creator'}` : '';
  }

  const toggle = document.getElementById('mobileToggle');
  const menu = document.getElementById('mobileMenu');
  if (toggle && menu && !toggle.dataset.bound) {
    toggle.dataset.bound = 'true';
    const setOpen = (open) => {
      menu.classList.toggle('open', open);
      menu.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      document.body.style.overflow = open ? 'hidden' : '';
    };
    toggle.addEventListener('click', () => setOpen(!menu.classList.contains('is-open')));
    menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') setOpen(false); });
  }

  const logoutBtn = document.getElementById('navLogout');
  const mobileLogoutBtn = document.getElementById('mobileNavLogout');
  if (logoutBtn && !logoutBtn.dataset.bound) {
    logoutBtn.dataset.bound = 'true';
    logoutBtn.addEventListener('click', (e) => { e.preventDefault(); logout(); });
  }
  if (mobileLogoutBtn && !mobileLogoutBtn.dataset.bound) {
    mobileLogoutBtn.dataset.bound = 'true';
    mobileLogoutBtn.addEventListener('click', (e) => { e.preventDefault(); logout(); });
  }

  if (!window.__ublScrollBound) {
    window.__ublScrollBound = true;
    const onScroll = () => document.querySelector('.navbar')?.classList.toggle('is-scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
}

function setPageTitle(title) { document.title = title ? `${title} - ${APP_NAME}` : APP_NAME; }
function shareLink(title, url) {
  if (navigator.share) {
    navigator.share({ title, url }).catch(() => {});
  } else {
    navigator.clipboard?.writeText(url);
    toast('Link imenakiliwa');
  }
}

renderSiteHeader();
renderSiteFooter();
