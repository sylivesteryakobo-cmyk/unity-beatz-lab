/* ============================================================
   Unity Beatz Lab — Challenge detail
   ============================================================ */
(async function loadChallenge() {
  initNav();

  const root = document.getElementById('challengeRoot');
  const id = new URLSearchParams(location.search).get('id');
  if (!id) {
    root.innerHTML = emptyState('🏆', 'Challenge haijapatikana', 'Rudi kwenye challenges na uchague moja.', '<a href="/challenges.html" class="btn-gold btn-sm">Rudi Challenges</a>');
    return;
  }

  try {
    const ch = await apiGet(`/challenges/${encodeURIComponent(id)}`);
    setPageTitle(ch.title);

    const submissions = ch.submissions || [];

    root.innerHTML = `
      <div class="panel challenge-card" style="padding:28px">
        <a href="/challenges.html" class="section-link">← Challenges</a>
        <div class="row-between" style="margin-top:18px">
          <span class="pill gold">Challenge</span>
          <span class="pill">${formatDate(ch.starts_at)} – ${formatDate(ch.ends_at)}</span>
        </div>
        <h1 class="detail-title" style="margin-top:16px">${escapeHtml(ch.title || 'Creator challenge')}</h1>
        <p class="muted" style="margin-top:14px;max-width:780px;line-height:1.8">${escapeHtml(ch.description || '')}</p>
        <div class="detail-meta">
          <span class="pill green">${escapeHtml(ch.theme || 'Open theme')}</span>
          ${ch.genre ? `<span class="pill">${escapeHtml(GENRE_LABELS[ch.genre] || ch.genre)}</span>` : ''}
          ${ch.prize ? `<span class="pill gold">${escapeHtml(ch.prize)}</span>` : ''}
          <span class="pill">${formatNumber(submissions.length)} entries</span>
        </div>
        <div class="card-actions" style="margin-top:22px">
          <a class="btn-gold" href="/create.html?challenge=${encodeURIComponent(ch.id)}">Unda entry</a>
          <a class="btn-secondary" href="/explore.html">Explore songs</a>
        </div>
      </div>

      <section class="section">
        <div class="section-head">
          <div>
            <span class="eyebrow">Submissions</span>
            <h2>Entries zilizowasilishwa</h2>
            <p>Vote for your favourite entry and help a creator rise.</p>
          </div>
        </div>
        <div class="grid-3">
          ${submissions.length ? submissions.map((s) => `
            <article class="panel song-card">
              <a class="card-media" href="/song.html?id=${encodeURIComponent(s.song_id)}" aria-label="Listen to ${escapeHtml(s.title || 'entry')}">
                ${coverMarkup(s.cover_art_url, s.title, s.genre)}
                <span class="card-badge">${escapeHtml(GENRE_LABELS[s.genre] || s.genre || 'Entry')}</span>
                <span class="card-play" aria-hidden="true">▶</span>
              </a>
              <div class="card-body">
                <h3 class="card-title"><a href="/song.html?id=${encodeURIComponent(s.song_id)}">${escapeHtml(s.title || 'Untitled entry')}</a></h3>
                <p class="card-sub">by <b>${escapeHtml(s.username || 'creator')}</b></p>
                <div class="card-stats">
                  <span>▲ ${formatNumber(s.votes_count || 0)}</span>
                  <span>▶ ${formatNumber(s.plays_count || 0)}</span>
                </div>
                <div class="card-actions">
                  <a class="btn-primary btn-sm" href="/song.html?id=${encodeURIComponent(s.song_id)}">Sikiliza</a>
                </div>
              </div>
            </article>`).join('')
            : emptyState('🎤', 'Bado hakuna entries', 'Kuwa wa kwanza kuwasilisha wimbo kwenye challenge hii.', `<a href="/create.html?challenge=${encodeURIComponent(ch.id)}" class="btn-gold btn-sm">Unda entry</a>`)}
        </div>
      </section>`;
  } catch (e) {
    root.innerHTML = emptyState('⚠️', 'Imeshindikana kupakia challenge', e.message);
  }
})();
