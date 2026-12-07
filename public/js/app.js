/* ============================================================
   Unity Beatz Lab - Shared Application Code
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
  return stored ? JSON.parse(stored) : null;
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
  if (!container) { container = document.createElement('div'); container.id='toast-container'; container.className='toast-container'; document.body.appendChild(container); }
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.3s'; setTimeout(() => el.remove(), 300); }, 3000);
}
function formatDate(dateString) { const d = new Date(dateString); return isNaN(d) ? '' : d.toLocaleDateString('sw-TZ', { year: 'numeric', month: 'short', day: 'numeric' }); }
function formatNumber(n){ return new Intl.NumberFormat('en-TZ').format(Number(n||0)); }
function formatTZS(n){ const v = Number(n||0); return v <= 0 ? 'Bure' : `TZS ${formatNumber(v)}`; }
function formatDuration(seconds){ const s=Math.max(0,Math.floor(seconds||0)); const m=Math.floor(s/60); const r=s%60; return `${String(m).padStart(2,'0')}:${String(r).padStart(2,'0')}`; }
function truncate(str, max){ if(!str) return ''; return str.length>max?str.slice(0,max)+'...':str; }
function randomProverb(){ return SWAHILI_PROVERBS[Math.floor(Math.random()*SWAHILI_PROVERBS.length)]; }
function escapeHtml(str=''){ return String(str).replace(/[&<>"']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m])); }
function qs(sel, root=document){ return root.querySelector(sel); }
function qsa(sel, root=document){ return [...root.querySelectorAll(sel)]; }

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

function initNav() {
  const user = getCurrentUser();
  const show = (id, on) => { const el = document.getElementById(id); if (el) el.style.display = on ? '' : 'none'; };
  const isAuthed = Boolean(user);
  show('navLogin', !isAuthed); show('navRegister', !isAuthed); show('navLogout', isAuthed); show('navProfile', isAuthed);
  show('mobileNavLogin', !isAuthed); show('mobileNavRegister', !isAuthed); show('mobileNavLogout', isAuthed); show('mobileNavProfile', isAuthed);
  const badge = document.getElementById('navUserBadge');
  if (badge) { badge.style.display = isAuthed ? 'inline-flex' : 'none'; badge.textContent = user ? `@${user.username}` : ''; }
  document.getElementById('mobileToggle')?.addEventListener('click', () => document.getElementById('mobileMenu')?.classList.toggle('open'));
  document.getElementById('navLogout')?.addEventListener('click', (e)=>{ e.preventDefault(); logout(); });
  document.getElementById('mobileNavLogout')?.addEventListener('click', (e)=>{ e.preventDefault(); logout(); });
}

function setPageTitle(title){ document.title = title ? `${title} - ${APP_NAME}` : APP_NAME; }
function shareLink(title, url){ if(navigator.share){ navigator.share({title, url}).catch(()=>{}); } else { navigator.clipboard?.writeText(url); toast('Link imenakiliwa'); } }
