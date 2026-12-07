(async function(){
  initNav();
  const grid = document.getElementById('songsGrid');
  const q = document.getElementById('q');
  const genre = document.getElementById('genre');
  const sort = document.getElementById('sort');
  const params = new URLSearchParams(location.search);
  if (params.get('q')) q.value = params.get('q');
  if (params.get('genre')) genre.value = params.get('genre');
  if (params.get('sort')) sort.value = params.get('sort');

  async function load(){
    grid.innerHTML = '<div class="empty">Inapakia...</div>';
    const p = new URLSearchParams();
    if (q.value.trim()) p.set('q', q.value.trim());
    if (genre.value) p.set('genre', genre.value);
    if (sort.value) p.set('sort', sort.value);
    history.replaceState(null,'',`/explore.html?${p.toString()}`);
    try {
      const data = await apiGet(`/songs?${p.toString()}`);
      const songs = data.songs || [];
      if (!songs.length) { grid.innerHTML = '<div class="empty">Hakuna matokeo. Jaribu filter tofauti.</div>'; return; }
      grid.innerHTML = songs.map(song => `
        <article class="panel song-card">
          ${song.cover_art_url ? `<img class="card-cover" src="${escapeHtml(song.cover_art_url)}" alt="">` : `<div class="card-cover" style="display:flex;align-items:center;justify-content:center;font-size:2rem">${GENRE_EMOJI[song.genre]||'🎵'}</div>`}
          <div class="card-top">
            <div style="min-width:0"><div class="card-title">${escapeHtml(song.title)}</div><div class="card-sub">by ${escapeHtml(song.user?.username||'creator')}</div></div>
            <span class="pill">${escapeHtml(GENRE_LABELS[song.genre]||song.genre)}</span>
          </div>
          <div class="card-stats"><span>▲ ${formatNumber(song.votes_count||0)}</span><span>▶ ${formatNumber(song.plays_count||0)}</span><span>💬 ${formatNumber(song.comments_count||0)}</span></div>
          <div class="card-actions"><a class="btn-primary btn-sm" href="/song.html?id=${encodeURIComponent(song.id)}">Open</a></div>
        </article>`).join('');
    } catch (e) { grid.innerHTML = `<div class="empty">${escapeHtml(e.message)}</div>`; }
  }
  document.getElementById('searchBtn').addEventListener('click', load);
  q.addEventListener('keydown', (e)=>{ if(e.key==='Enter') load(); });
  genre.addEventListener('change', load);
  sort.addEventListener('change', load);
  load();
})();
