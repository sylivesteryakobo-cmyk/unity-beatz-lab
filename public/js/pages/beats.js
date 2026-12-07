(async function(){
  initNav();
  const grid = document.getElementById('beatsGrid');
  const q = document.getElementById('q');
  const genre = document.getElementById('genre');
  const sort = document.getElementById('sort');
  const maxPrice = document.getElementById('maxPrice');
  async function load(){
    grid.innerHTML = '<div class="empty">Inapakia beats...</div>';
    const p = new URLSearchParams();
    if(q.value.trim()) p.set('q', q.value.trim());
    if(genre.value) p.set('genre', genre.value);
    if(sort.value) p.set('sort', sort.value);
    if(maxPrice.value!=='') p.set('max_price', maxPrice.value);
    try{
      const data = await apiGet(`/beats?${p.toString()}`);
      const beats = data.beats||[];
      if(!beats.length){ grid.innerHTML='<div class="empty">Hakuna beats kwa filter hii. <a href="/upload-beat.html" style="color:var(--ub-green2)">Upload beat</a>.</div>'; return; }
      grid.innerHTML = beats.map(b=>`
        <article class="panel beat-card">
          ${b.cover_art_url?`<img class="card-cover" src="${escapeHtml(b.cover_art_url)}" alt="">`:`<div class="card-cover" style="display:flex;align-items:center;justify-content:center;font-size:2rem">${GENRE_EMOJI[b.genre]||'🎹'}</div>`}
          <div class="card-top"><div style="min-width:0"><div class="card-title">${escapeHtml(b.title)}</div><div class="card-sub">prod. ${escapeHtml(b.producer?.username||'producer')} ${b.bpm?`• ${b.bpm} BPM`:''}</div></div><span class="pill gold">${escapeHtml(formatTZS(b.price_tzs))}</span></div>
          <div class="meta"><span class="pill">${escapeHtml(GENRE_LABELS[b.genre]||b.genre)}</span>${b.mood?`<span class="pill">${escapeHtml(b.mood)}</span>`:''}<span class="pill">${escapeHtml(b.license_type)}</span></div>
          <p class="muted2" style="font-size:.85rem;line-height:1.6">${escapeHtml(truncate(b.description||'Beat tayari kwa matumizi.', 90))}</p>
          <div class="card-stats"><span>♥ ${formatNumber(b.likes_count||0)}</span><span>▶ ${formatNumber(b.plays_count||0)}</span></div>
          <div class="card-actions"><a class="btn-primary btn-sm" href="/beat.html?id=${encodeURIComponent(b.id)}">Listen / Get</a><button class="btn-secondary btn-sm" data-like-beat="${escapeHtml(b.id)}">${b.liked?'♥ Liked':'♡ Like'}</button></div>
        </article>`).join('');
      grid.querySelectorAll('[data-like-beat]').forEach(btn=>btn.addEventListener('click', async()=>{
        try{ const r=await apiPost(`/beats/${btn.dataset.likeBeat}/like`,{},true); btn.textContent=r.liked?'♥ Liked':'♡ Like'; toast(r.liked?'Umeipenda beat':'Umeondoa like'); }
        catch(e){ toast(e.message,'error'); }
      }));
    }catch(e){ grid.innerHTML=`<div class="empty">${escapeHtml(e.message)}</div>`; }
  }
  document.getElementById('searchBtn').addEventListener('click', load);
  q.addEventListener('keydown',e=>{if(e.key==='Enter')load();});
  [genre,sort,maxPrice].forEach(el=>el.addEventListener('change',load));
  load();
})();
