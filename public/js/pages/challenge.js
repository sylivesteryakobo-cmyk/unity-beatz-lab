(async function(){
  initNav();
  const root = document.getElementById('challengeRoot');
  const id = new URLSearchParams(location.search).get('id');
  if(!id){ root.innerHTML='<div class="empty">Challenge haijapatikana.</div>'; return; }
  try{
    const ch = await apiGet(`/challenges/${encodeURIComponent(id)}`);
    setPageTitle(ch.title);
    root.innerHTML = `
      <div class="panel">
        <a href="/challenges.html" class="text-kijani-light font-mono text-sm no-underline">← Challenges</a>
        <div class="row-between" style="margin-top:10px"><span class="pill gold">Challenge</span><span class="pill">${formatDate(ch.starts_at)} - ${formatDate(ch.ends_at)}</span></div>
        <h1 style="font-family:Ubuntu,sans-serif;font-size:2.2rem;margin-top:10px">${escapeHtml(ch.title)}</h1>
        <p class="muted" style="margin-top:10px;line-height:1.8;max-width:800px">${escapeHtml(ch.description)}</p>
        <div class="meta" style="margin-top:14px"><span class="pill green">${escapeHtml(ch.theme||'Open theme')}</span>${ch.genre?`<span class="pill">${escapeHtml(GENRE_LABELS[ch.genre]||ch.genre)}</span>`:''}${ch.prize?`<span class="pill gold">${escapeHtml(ch.prize)}</span>`:''}</div>
        <div class="card-actions" style="margin-top:16px"><a class="btn-gold" href="/create.html?challenge=${encodeURIComponent(ch.id)}">Unda entry</a></div>
      </div>
      <div class="section">
        <div class="section-head"><div><span class="eyebrow">Submissions</span><h2>Entries zilizowasilishwa</h2></div></div>
        <div class="grid-3">${(ch.submissions||[]).map(s=>`
          <article class="panel song-card">
            ${s.cover_art_url?`<img class="card-cover" src="${escapeHtml(s.cover_art_url)}" alt="">`:`<div class="card-cover" style="display:flex;align-items:center;justify-content:center;font-size:2rem">${GENRE_EMOJI[s.genre]||'🎵'}</div>`}
            <div class="card-title">${escapeHtml(s.title)}</div>
            <div class="card-sub">by ${escapeHtml(s.username||'creator')}</div>
            <div class="card-stats"><span>▲ ${formatNumber(s.votes_count||0)}</span><span>▶ ${formatNumber(s.plays_count||0)}</span></div>
            <div class="card-actions"><a class="btn-primary btn-sm" href="/song.html?id=${encodeURIComponent(s.song_id)}">Sikiliza</a></div>
          </article>`).join('') || '<div class="empty">Bado hakuna entries. Kuwa wa kwanza.</div>'}</div>
      </div>`;
  }catch(e){ root.innerHTML=`<div class="empty">${escapeHtml(e.message)}</div>`; }
})();
