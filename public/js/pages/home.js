/* Unity Beatz Lab - Home page */
(async function(){
  initNav();
  const trendingEl = document.getElementById('trendingSongs');
  const latestEl = document.getElementById('latestSongs');
  const beatsEl = document.getElementById('topBeats');
  const challengesEl = document.getElementById('homeChallenges');
  const esc = escapeHtml;

  function songCard(song){
    const art = song.cover_art_url ? `<img class="card-cover" src="${esc(song.cover_art_url)}" alt="">` : `<div class="card-cover" style="display:flex;align-items:center;justify-content:center;font-size:2rem">${GENRE_EMOJI[song.genre]||'🎵'}</div>`;
    return `<article class="panel song-card">
      ${art}
      <div class="card-top">
        <div style="min-width:0">
          <div class="card-title">${esc(song.title)}</div>
          <div class="card-sub">by ${esc(song.user?.username || 'creator')} • ${formatDate(song.created_at)}</div>
        </div>
        <span class="pill">${esc(GENRE_LABELS[song.genre] || song.genre)}</span>
      </div>
      <div class="card-stats"><span>▲ ${formatNumber(song.votes_count||0)}</span><span>▶ ${formatNumber(song.plays_count||0)}</span><span>💬 ${formatNumber(song.comments_count||0)}</span></div>
      <div class="card-actions">
        <a class="btn-primary btn-sm" href="/song.html?id=${encodeURIComponent(song.id)}">Open</a>
        <button class="btn-secondary btn-sm" data-share-song="${esc(song.id)}" data-title="${esc(song.title)}">Share</button>
      </div>
    </article>`;
  }

  function beatCard(beat){
    const art = beat.cover_art_url ? `<img class="card-cover" src="${esc(beat.cover_art_url)}" alt="">` : `<div class="card-cover" style="display:flex;align-items:center;justify-content:center;font-size:2rem">${GENRE_EMOJI[beat.genre]||'🎹'}</div>`;
    return `<article class="panel beat-card">
      ${art}
      <div class="card-top">
        <div style="min-width:0">
          <div class="card-title">${esc(beat.title)}</div>
          <div class="card-sub">prod. ${esc(beat.producer?.username||'producer')} ${beat.bpm?`• ${beat.bpm} BPM`:''}</div>
        </div>
        <span class="pill gold">${esc(formatTZS(beat.price_tzs))}</span>
      </div>
      <div class="meta"><span class="pill">${esc(GENRE_LABELS[beat.genre]||beat.genre)}</span><span class="pill">${esc(beat.license_type||'free')}</span></div>
      <div class="card-stats"><span>♥ ${formatNumber(beat.likes_count||0)}</span><span>▶ ${formatNumber(beat.plays_count||0)}</span></div>
      <div class="card-actions">
        <a class="btn-primary btn-sm" href="/beat.html?id=${encodeURIComponent(beat.id)}">Listen / Get</a>
      </div>
    </article>`;
  }

  function challengeCard(ch){
    const end = new Date(ch.ends_at);
    const days = Math.ceil((end - new Date())/(1000*60*60*24));
    return `<article class="panel challenge-card">
      <div class="row-between"><span class="pill gold">Challenge</span><span class="pill">${days>0?`${days} days left`:'Ended'}</span></div>
      <div class="card-title" style="font-size:1.25rem">${esc(ch.title)}</div>
      <p class="muted" style="line-height:1.7">${esc(ch.description)}</p>
      <div class="meta"><span class="pill green">${esc(ch.theme||'Open theme')}</span><span class="pill">${formatNumber(ch.submissions_count||0)} submissions</span></div>
      <div class="card-actions"><a class="btn-secondary btn-sm" href="/challenge.html?id=${encodeURIComponent(ch.id)}">View challenge</a><a class="btn-primary btn-sm" href="/create.html?challenge=${encodeURIComponent(ch.id)}">Join challenge</a></div>
    </article>`;
  }

  try {
    const data = await apiGet('/feed/home');
    const stats = data.stats || {};
    document.getElementById('statCreators').textContent = formatNumber(stats.creators||0);
    document.getElementById('statSongs').textContent = formatNumber(stats.songs||0);
    document.getElementById('statBeats').textContent = formatNumber(stats.beats||0);
    document.getElementById('statPlays').textContent = formatNumber(stats.plays||0);

    trendingEl.innerHTML = (data.trending_songs||[]).map(songCard).join('') || `<div class="empty">Hakuna nyimbo bado. Kuwa wa kwanza kuunda.</div>`;
    latestEl.innerHTML = (data.latest_songs||[]).map(songCard).join('') || `<div class="empty">No songs yet.</div>`;
    beatsEl.innerHTML = (data.top_beats||[]).map(beatCard).join('') || `<div class="empty">Hakuna beats bado. <a href="/upload-beat.html" style="color:var(--ub-green2)">Upload beat ya kwanza</a>.</div>`;
    challengesEl.innerHTML = (data.challenges||[]).map(challengeCard).join('') || `<div class="empty">Challenges zitaonekana hapa.</div>`;

    document.querySelectorAll('[data-share-song]').forEach(btn => btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-share-song');
      shareLink(btn.getAttribute('data-title') || 'Unity Beatz Lab', `${location.origin}/song.html?id=${id}`);
    }));
  } catch (err) {
    console.error(err);
    trendingEl.innerHTML = `<div class="empty">Imeshindikana kupakia data. Hakikisha backend inafanya kazi na MySQL imeunganishwa.</div>`;
  }
})();
