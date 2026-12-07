(async function(){
  initNav();
  const root = document.getElementById('challengesList');
  try{
    const items = await apiGet('/challenges');
    if(!items.length){ root.innerHTML='<div class="empty">Hakuna challenge kwa sasa.</div>'; return; }
    root.innerHTML = items.map(ch=>{
      const end = new Date(ch.ends_at); const days = Math.ceil((end-new Date())/(1000*60*60*24));
      return `<article class="panel challenge-card">
        <div class="row-between"><span class="pill gold">Challenge</span><span class="pill">${days>0?`${days} siku zimebaki`:'Imeisha'}</span></div>
        <div class="card-title" style="font-size:1.35rem">${escapeHtml(ch.title)}</div>
        <p class="muted" style="line-height:1.7">${escapeHtml(ch.description)}</p>
        <div class="meta"><span class="pill green">${escapeHtml(ch.theme||'Open theme')}</span>${ch.genre?`<span class="pill">${escapeHtml(GENRE_LABELS[ch.genre]||ch.genre)}</span>`:''}<span class="pill">${formatNumber(ch.submissions_count||0)} submissions</span></div>
        ${ch.prize?`<div class="notice">Tuzo: ${escapeHtml(ch.prize)}</div>`:''}
        <div class="card-actions"><a class="btn-secondary btn-sm" href="/challenge.html?id=${encodeURIComponent(ch.id)}">View details</a><a class="btn-primary btn-sm" href="/create.html?challenge=${encodeURIComponent(ch.id)}">Join now</a></div>
      </article>`;
    }).join('');
  }catch(e){ root.innerHTML=`<div class="empty">${escapeHtml(e.message)}</div>`; }
})();
