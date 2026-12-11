/* ============================================================
   Unity Beatz Lab — Beat detail
   ============================================================ */
(async function loadBeat() {
  initNav();

  const root = document.getElementById('beatPage');
  const id = new URLSearchParams(location.search).get('id');
  if (!id) {
    root.innerHTML = emptyState('🎛️', 'Beat haijapatikana', 'Rudi marketplace na uchague beat nyingine.', '<a href="/beats.html" class="btn-gold btn-sm">Rudi Beats</a>');
    return;
  }

  try {
    const beat = await apiGet(`/beats/${encodeURIComponent(id)}`);
    setPageTitle(beat.title);

    const cover = beat.cover_art_url
      ? `<img class="detail-cover" src="${escapeHtml(beat.cover_art_url)}" alt="Cover art for ${escapeHtml(beat.title || 'beat')}">`
      : `<div class="detail-cover detail-cover-fallback" aria-hidden="true">${GENRE_EMOJI[beat.genre] || '🎹'}</div>`;

    const licenseNote = beat.license_type === 'exclusive'
      ? 'Exclusive rights — beat is removed from the marketplace after purchase.'
      : 'License terms are set by the producer. Confirm usage before release.';

    root.innerHTML = `
      <div class="detail-grid">
        <aside class="panel detail-media">
          ${cover}
          <div class="detail-player">
            <audio id="beatAudio" controls preload="metadata" src="${escapeHtml(beat.audio_preview_url)}"></audio>
          </div>
          <div class="card-stats" style="margin-top:14px">
            <span>♥ ${formatNumber(beat.likes_count || 0)} likes</span>
            <span>▶ ${formatNumber(beat.plays_count || 0)} plays</span>
          </div>
        </aside>

        <div class="detail-body">
          <header>
            <a href="/beats.html" class="section-link">← Marketplace</a>
            <div class="detail-topline" style="margin-top:16px">
              <span class="eyebrow">Beat · ${escapeHtml(GENRE_LABELS[beat.genre] || beat.genre || 'Production')}</span>
              <span class="pill green">${escapeHtml(beat.license_type || 'free')}</span>
            </div>
            <h1 class="detail-title">${escapeHtml(beat.title || 'Untitled beat')}</h1>
            <p class="detail-byline">
              prod. <b>${escapeHtml(beat.producer?.username || 'producer')}</b>
              ${beat.producer?.region ? ` · ${escapeHtml(beat.producer.region)}` : ''}
            </p>
            <div class="detail-meta">
              <span class="pill gold">${escapeHtml(GENRE_LABELS[beat.genre] || beat.genre || 'Beat')}</span>
              ${beat.mood ? `<span class="pill">${escapeHtml(beat.mood)}</span>` : ''}
              ${beat.bpm ? `<span class="pill">${beat.bpm} BPM</span>` : ''}
              ${beat.musical_key ? `<span class="pill">Key ${escapeHtml(beat.musical_key)}</span>` : ''}
            </div>
          </header>

          <div class="lyric-block">
            <h3>About this beat</h3>
            <p>${escapeHtml(beat.description || 'No description provided.')}</p>
          </div>

          <div class="price-card">
            <div>
              <span class="eyebrow">License price</span>
              <div class="price">${escapeHtml(formatTZS(beat.price_tzs))}</div>
              <p class="help" style="margin-top:4px">${escapeHtml(licenseNote)}</p>
            </div>
            <a class="btn-gold" href="mailto:?subject=${encodeURIComponent(`Beat license: ${beat.title}`)}&body=${encodeURIComponent(`Ninapenda kulipia/license beat: ${beat.title}\n${location.href}`)}">Request / Buy</a>
          </div>

          <div class="action-row">
            <button id="likeBtn" type="button" class="btn-secondary" aria-pressed="${Boolean(beat.liked)}">${beat.liked ? '♥ Liked' : '♡ Like'}</button>
            <button id="copyBtn" type="button" class="btn-ghost">Copy link</button>
          </div>

          <p class="help">"Request / Buy" inafungua mawasiliano ya haraka. Unaweza kuunganisha Mobile Money / checkout baadaye kwenye endpoint ya payments.</p>
        </div>
      </div>`;

    const audio = document.getElementById('beatAudio');
    let counted = false;
    audio?.addEventListener('play', async () => {
      if (counted) return;
      counted = true;
      try { await apiPost(`/beats/${encodeURIComponent(id)}/play`, {}); } catch {}
    });

    const likeBtn = document.getElementById('likeBtn');
    likeBtn?.addEventListener('click', async () => {
      try {
        const r = await apiPost(`/beats/${encodeURIComponent(id)}/like`, {}, true);
        likeBtn.textContent = r.liked ? '♥ Liked' : '♡ Like';
        likeBtn.setAttribute('aria-pressed', String(Boolean(r.liked)));
        toast(r.liked ? 'Umeipenda beat' : 'Umeondoa like');
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    document.getElementById('copyBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(location.href);
      toast('Link imenakiliwa');
    });
  } catch (e) {
    root.innerHTML = emptyState('⚠️', 'Imeshindikana kupakia beat', e.message);
  }
})();
