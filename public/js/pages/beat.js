(async function(){
  initNav();
  const root = document.getElementById('beatPage');
  const id = new URLSearchParams(location.search).get('id');
  if(!id){ root.innerHTML='<div class="empty">Beat haijapatikana.</div>'; return; }
  try{
    const beat = await apiGet(`/beats/${encodeURIComponent(id)}`);
    setPageTitle(beat.title);
    root.innerHTML = `
      <div class="grid-2" style="align-items:start">
        <div class="panel">
          ${beat.cover_art_url?`<img class="card-cover" style="aspect-ratio:1/1;max-height:420px" src="${escapeHtml(beat.cover_art_url)}" alt="">`:`<div class="card-cover" style="aspect-ratio:1/1;max-height:420px;display:flex;align-items:center;justify-content:center;font-size:4rem">${GENRE_EMOJI[beat.genre]||'🎹'}</div>`}
          <div style="margin-top:14px" class="player-shell"><audio id="beatAudio" controls src="${escapeHtml(beat.audio_preview_url)}"></audio></div>
        </div>
        <div class="panel">
          <span class="eyebrow">Beat marketplace</span>
          <h1 style="font-family:Ubuntu,sans-serif;font-size:2.2rem;margin-top:8px;line-height:1.1">${escapeHtml(beat.title)}</h1>
          <p class="muted" style="margin-top:8px">prod. <strong>${escapeHtml(beat.producer?.username||'producer')}</strong> ${beat.producer?.region?`• ${escapeHtml(beat.producer.region)}`:''}</p>
          <div class="meta" style="margin-top:14px">
            <span class="pill">${escapeHtml(GENRE_LABELS[beat.genre]||beat.genre)}</span>
            ${beat.mood?`<span class="pill">${escapeHtml(beat.mood)}</span>`:''}
            ${beat.bpm?`<span class="pill">${beat.bpm} BPM</span>`:''}
            ${beat.musical_key?`<span class="pill">Key ${escapeHtml(beat.musical_key)}</span>`:''}
          </div>
          <p class="muted" style="margin-top:16px;line-height:1.8">${escapeHtml(beat.description||'No description provided.')}</p>
          <div class="panel soft" style="margin-top:16px">
            <div class="row-between"><span class="muted2">License</span><span class="pill green">${escapeHtml(beat.license_type)}</span></div>
            <div class="row-between" style="margin-top:10px"><span class="muted2">Price</span><span style="font-family:Ubuntu,sans-serif;font-size:1.3rem;font-weight:700;color:#f3d37a">${escapeHtml(formatTZS(beat.price_tzs))}</span></div>
          </div>
          <div class="card-actions" style="margin-top:16px">
            <button id="likeBtn" class="btn-secondary">${beat.liked?'♥ Liked':'♡ Like'}</button>
            <button id="copyBtn" class="btn-secondary">Copy link</button>
            <a class="btn-gold" href="mailto:?subject=${encodeURIComponent('Beat license: '+beat.title)}&body=${encodeURIComponent('Ninapenda kulipia/license beat: '+beat.title+'\\n'+location.href)}">Request / Buy</a>
          </div>
          <p class="help" style="margin-top:10px">"Buy/Request" inafungua mawasiliano ya haraka. Unaweza kuunganisha Mobile Money/checkout baadaye kwenye endpoint ya payments.</p>
          <div class="card-stats" style="margin-top:14px"><span>♥ ${formatNumber(beat.likes_count||0)}</span><span>▶ ${formatNumber(beat.plays_count||0)}</span></div>
        </div>
      </div>`;
    const audio = document.getElementById('beatAudio');
    let counted=false;
    audio.addEventListener('play', async ()=>{ if(counted) return; counted=true; try{ await apiPost(`/beats/${encodeURIComponent(id)}/play`,{}); }catch{} });
    document.getElementById('likeBtn').addEventListener('click', async (e)=>{
      try{ const r = await apiPost(`/beats/${encodeURIComponent(id)}/like`,{},true); e.target.textContent=r.liked?'♥ Liked':'♡ Like'; toast(r.liked?'Umeipenda beat':'Umeondoa like'); }
      catch(err){ toast(err.message,'error'); }
    });
    document.getElementById('copyBtn').addEventListener('click', ()=>{ navigator.clipboard?.writeText(location.href); toast('Link imenakiliwa'); });
  }catch(e){ root.innerHTML = `<div class="empty">${escapeHtml(e.message)}</div>`; }
})();
