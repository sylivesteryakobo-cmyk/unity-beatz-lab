/* ============================================================
   Unity Beatz Lab — Creator profile
   ============================================================ */
let profileUser = null;
let profileData = null;
let editing = false;
let mySongs = [];
let myBeats = [];

async function loadProfile() {
  initNav();

  const container = document.getElementById('profileContent');
  if (!container) return;

  const user = await requireAuth();
  if (!user) { window.location.href = '/login.html'; return; }
  profileUser = user;

  try {
    const [profileRes, songsRes, beatsRes] = await Promise.all([
      apiGet(`/users/${encodeURIComponent(user.id)}`),
      apiGet(`/songs?user_id=${encodeURIComponent(user.id)}&limit=50&sort=new`),
      apiGet(`/beats?producer_id=${encodeURIComponent(user.id)}&limit=50&sort=new`).catch(() => ({ beats: [] })),
    ]);

    profileData = profileRes;
    mySongs = songsRes.songs || profileRes.songs || [];
    myBeats = beatsRes.beats || profileRes.beats || [];
    renderProfile();
  } catch (e) {
    container.innerHTML = emptyState('⚠️', 'Imeshindikana kupakia profile', e.message);
  }
}

function renderProfile() {
  const container = document.getElementById('profileContent');
  if (!container || !profileData) return;

  const avatar = profileData.avatar_url
    ? `<img class="avatar profile-avatar" src="${escapeHtml(profileData.avatar_url)}" alt="${escapeHtml(profileData.username || 'Creator')} avatar">`
    : `<div class="avatar profile-avatar" aria-hidden="true">${escapeHtml((profileData.username || 'U').slice(0, 1).toUpperCase())}</div>`;

  const plays = (mySongs || []).reduce((a, s) => a + (s.plays_count || 0), 0);

  container.innerHTML = `
    <div class="panel profile-hero">
      <div class="profile-identity">
        ${avatar}
        <div class="profile-main">
          <span class="eyebrow">Creator profile</span>
          <h1>${escapeHtml(profileData.username || 'Creator')}</h1>
          <p class="profile-bio">${escapeHtml(profileData.bio || 'Ongeza bio yako ili watu wakujue.')}</p>
          <div class="meta" style="margin-top:12px">
            <span class="pill green">${escapeHtml(profileData.role || 'creator')}</span>
            ${profileData.region ? `<span class="pill">${escapeHtml(profileData.region)}</span>` : ''}
            <span class="pill">Joined ${formatDate(profileData.created_at)}</span>
          </div>
        </div>
        <div class="profile-actions">
          <button id="editBtn" type="button" class="btn-secondary btn-sm">${editing ? 'Close' : 'Edit profile'}</button>
          <a href="/upload-beat.html" class="btn-primary btn-sm">Upload beat</a>
        </div>
      </div>

      ${editing ? `
      <div class="divider"></div>
      <div class="form-stack">
        <div class="form-grid">
          <div><label for="editUsername">Username</label><input id="editUsername" class="input w-full" value="${escapeHtml(profileData.username || '')}" /></div>
          <div><label for="editRegion">Region</label><input id="editRegion" class="input w-full" value="${escapeHtml(profileData.region || '')}" /></div>
        </div>
        <div class="form-grid">
          <div>
            <label for="editRole">Role</label>
            <select id="editRole" class="select w-full">
              <option value="both">Artist & Producer</option>
              <option value="artist">Artist</option>
              <option value="producer">Producer</option>
            </select>
          </div>
          <div><label for="editAvatar">Avatar image</label><input id="editAvatar" type="file" accept="image/*" class="input w-full" /></div>
        </div>
        <div><label for="editBio">Bio</label><textarea id="editBio" class="input w-full" rows="3">${escapeHtml(profileData.bio || '')}</textarea></div>
        <div class="action-row"><button id="saveProfileBtn" type="button" class="btn-gold">Save changes</button></div>
      </div>` : ''}

      <div class="stat-row" style="margin-top:22px">
        <div class="stat"><div class="num">${formatNumber(profileData.total_votes_received || 0)}</div><div class="lbl">Total votes</div></div>
        <div class="stat"><div class="num">${formatNumber(profileData.songs_created || mySongs.length || 0)}</div><div class="lbl">Songs</div></div>
        <div class="stat"><div class="num">${formatNumber(profileData.beats_uploaded || myBeats.length || 0)}</div><div class="lbl">Beats</div></div>
        <div class="stat"><div class="num">${formatNumber(plays)}</div><div class="lbl">Song plays</div></div>
      </div>
    </div>

    <section class="section">
      <div class="section-head">
        <div><span class="eyebrow">My songs</span><h2>Nyimbo zako</h2><p>Everything you have published from the studio.</p></div>
        <a href="/create.html" class="btn-secondary btn-sm">Create new</a>
      </div>
      <div class="grid-3">
        ${mySongs.length
          ? mySongs.map((song) => songCardHTML(song)).join('')
          : emptyState('🎵', 'Bado hujatengeneza wimbo', 'Anza studio na uchapishe wimbo wako wa kwanza.', '<a href="/create.html" class="btn-gold btn-sm">Unda wimbo</a>')}
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div><span class="eyebrow">My beats</span><h2>Beats zako</h2><p>The sounds you are selling in the marketplace.</p></div>
        <a href="/upload-beat.html" class="btn-secondary btn-sm">Upload beat</a>
      </div>
      <div class="grid-3">
        ${myBeats.length
          ? myBeats.map((beat) => beatCardHTML(beat)).join('')
          : emptyState('🎹', 'Bado hujaweka beat sokoni', 'Weka beat yako kwa bei yako na uanze kupata wateja.', '<a href="/upload-beat.html" class="btn-gold btn-sm">Upload beat</a>')}
      </div>
    </section>`;

  document.getElementById('editBtn')?.addEventListener('click', () => { editing = !editing; renderProfile(); });

  if (editing) {
    const roleSelect = document.getElementById('editRole');
    if (roleSelect) roleSelect.value = profileData.role || 'both';
    document.getElementById('saveProfileBtn')?.addEventListener('click', saveProfile);
  }
}

async function saveProfile() {
  const username = document.getElementById('editUsername').value.trim();
  const region = document.getElementById('editRegion').value.trim();
  const bio = document.getElementById('editBio').value.trim();
  const role = document.getElementById('editRole').value;
  const avatarFile = document.getElementById('editAvatar').files?.[0];
  const btn = document.getElementById('saveProfileBtn');

  btn.disabled = true;
  btn.textContent = 'Inahifadhi...';

  try {
    let avatar_url = profileData.avatar_url || null;
    if (avatarFile) {
      const up = await apiUpload(avatarFile, 'avatar', true);
      avatar_url = up.url;
    }
    const updated = await apiPatch('/users/me', { username, region, bio, role, avatar_url }, true);
    setCurrentUser(updated);
    profileData = { ...profileData, ...updated };
    editing = false;
    toast('Profile imesasishwa');
    renderProfile();
    initNav();
  } catch (e) {
    toast(e.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save changes';
  }
}

loadProfile();
