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
      apiGet(`/beats?producer_id=${encodeURIComponent(user.id)}&limit=50&sort=new`).catch(()=>({beats:[]}))
    ]);
    profileData = profileRes;
    mySongs = songsRes.songs || profileRes.songs || [];
    myBeats = beatsRes.beats || profileRes.beats || [];
    renderProfile();
  } catch (e) {
    container.innerHTML = `<div class="empty">${escapeHtml(e.message)}</div>`;
  }
}

function renderProfile() {
  const container = document.getElementById('profileContent');
  if (!container || !profileData) return;
  const avatar = profileData.avatar_url ? `<img class="avatar" style="width:72px;height:72px" src="${escapeHtml(profileData.avatar_url)}" alt="">` : `<div class="avatar" style="width:72px;height:72px;font-size:1.4rem">${escapeHtml((profileData.username||'U').slice(0,1).toUpperCase())}</div>`;
  container.innerHTML = `
    <div class="panel">
      <div class="row-between" style="align-items:flex-start">
        <div class="user-inline" style="align-items:flex-start;gap:16px">
          ${avatar}
          <div>
            <span class="eyebrow">Creator profile</span>
            <h1 style="font-family:Ubuntu,sans-serif;font-size:2rem;margin-top:6px">${escapeHtml(profileData.username)}</h1>
            <p class="muted" style="margin-top:6px;line-height:1.7">${escapeHtml(profileData.bio || 'Ongeza bio yako ili watu wakujue.')}</p>
            <div class="meta" style="margin-top:10px">
              <span class="pill green">${escapeHtml(profileData.role||'creator')}</span>
              ${profileData.region?`<span class="pill">${escapeHtml(profileData.region)}</span>`:''}
              <span class="pill">Joined ${formatDate(profileData.created_at)}</span>
            </div>
          </div>
        </div>
        <div class="card-actions">
          <button id="editBtn" class="btn-secondary btn-sm">${editing?'Close':'Edit profile'}</button>
          <a href="/upload-beat.html" class="btn-primary btn-sm">Upload beat</a>
        </div>
      </div>
      ${editing ? `
      <div class="divider"></div>
      <div class="form-grid">
        <div><label>Username</label><input id="editUsername" class="input w-full" value="${escapeHtml(profileData.username||'')}" /></div>
        <div><label>Region</label><input id="editRegion" class="input w-full" value="${escapeHtml(profileData.region||'')}" /></div>
      </div>
      <div class="form-grid" style="margin-top:12px">
        <div><label>Role</label><select id="editRole" class="select w-full"><option value="both">Artist & Producer</option><option value="artist">Artist</option><option value="producer">Producer</option></select></div>
        <div><label>Avatar image</label><input id="editAvatar" type="file" accept="image/*" class="input w-full" /></div>
      </div>
      <div style="margin-top:12px"><label>Bio</label><textarea id="editBio" class="input w-full">${escapeHtml(profileData.bio||'')}</textarea></div>
      <div class="card-actions" style="margin-top:12px"><button id="saveProfileBtn" class="btn-gold btn-sm">Save</button></div>` : ''}
      <div class="stat-row" style="margin-top:18px">
        <div class="stat"><div class="num">${formatNumber(profileData.total_votes_received||0)}</div><div class="lbl">TOTAL VOTES</div></div>
        <div class="stat"><div class="num">${formatNumber(profileData.songs_created||mySongs.length||0)}</div><div class="lbl">SONGS</div></div>
        <div class="stat"><div class="num">${formatNumber(profileData.beats_uploaded||myBeats.length||0)}</div><div class="lbl">BEATS</div></div>
        <div class="stat"><div class="num">${formatNumber((mySongs||[]).reduce((a,s)=>a+(s.plays_count||0),0))}</div><div class="lbl">SONG PLAYS</div></div>
      </div>
    </div>

    <div class="section">
      <div class="section-head"><div><span class="eyebrow">My songs</span><h2>Nyimbo zako</h2></div><a href="/create.html" class="btn-secondary btn-sm">Create new</a></div>
      <div class="grid-3">${mySongs.length ? mySongs.map(songCard).join('') : `<div class="empty">Bado hujatengeneza wimbo. <a href="/create.html" style="color:var(--ub-green2)">Anza sasa</a>.</div>`}</div>
    </div>

    <div class="section">
      <div class="section-head"><div><span class="eyebrow">My beats</span><h2>Beats zako</h2></div><a href="/upload-beat.html" class="btn-secondary btn-sm">Upload beat</a></div>
      <div class="grid-3">${myBeats.length ? myBeats.map(beatCard).join('') : `<div class="empty">Bado hujaweka beat sokoni.</div>`}</div>
    </div>`;

  document.getElementById('editBtn')?.addEventListener('click', ()=>{ editing=!editing; renderProfile(); });
  if (editing) {
    document.getElementById('editRole').value = profileData.role || 'both';
    document.getElementById('saveProfileBtn')?.addEventListener('click', saveProfile);
  }
}

function songCard(song){
  return `<article class="panel song-card">
    ${song.cover_art_url ? `<img class="card-cover" src="${escapeHtml(song.cover_art_url)}" alt="">` : `<div class="card-cover" style="display:flex;align-items:center;justify-content:center;font-size:2rem">${GENRE_EMOJI[song.genre]||'🎵'}</div>`}
    <div class="card-title">${escapeHtml(song.title)}</div>
    <div class="card-sub">${formatDate(song.created_at)}</div>
    <div class="card-stats"><span>▲ ${formatNumber(song.votes_count||0)}</span><span>▶ ${formatNumber(song.plays_count||0)}</span></div>
    <div class="card-actions"><a class="btn-primary btn-sm" href="/song.html?id=${encodeURIComponent(song.id)}">Open</a></div>
  </article>`;
}
function beatCard(beat){
  return `<article class="panel beat-card">
    ${beat.cover_art_url ? `<img class="card-cover" src="${escapeHtml(beat.cover_art_url)}" alt="">` : `<div class="card-cover" style="display:flex;align-items:center;justify-content:center;font-size:2rem">${GENRE_EMOJI[beat.genre]||'🎹'}</div>`}
    <div class="card-title">${escapeHtml(beat.title)}</div>
    <div class="card-sub">${escapeHtml(formatTZS(beat.price_tzs))}</div>
    <div class="card-stats"><span>♥ ${formatNumber(beat.likes_count||0)}</span><span>▶ ${formatNumber(beat.plays_count||0)}</span></div>
    <div class="card-actions"><a class="btn-primary btn-sm" href="/beat.html?id=${encodeURIComponent(beat.id)}">Open</a></div>
  </article>`;
}

async function saveProfile(){
  const username = document.getElementById('editUsername').value.trim();
  const region = document.getElementById('editRegion').value.trim();
  const bio = document.getElementById('editBio').value.trim();
  const role = document.getElementById('editRole').value;
  const avatarFile = document.getElementById('editAvatar').files?.[0];
  const btn = document.getElementById('saveProfileBtn');
  btn.disabled = true; btn.textContent = 'Inahifadhi...';
  try{
    let avatar_url = profileData.avatar_url || null;
    if (avatarFile) { const up = await apiUpload(avatarFile, 'avatar', true); avatar_url = up.url; }
    const updated = await apiPatch('/users/me', { username, region, bio, role, avatar_url }, true);
    setCurrentUser(updated);
    profileData = { ...profileData, ...updated };
    editing = false;
    toast('Profile imesasishwa');
    renderProfile();
    initNav();
  }catch(e){ toast(e.message,'error'); }
  finally{ btn.disabled=false; btn.textContent='Save'; }
}

loadProfile();
