/* ============================================================
   Unity Beatz Lab — Song detail
   ============================================================ */
(async function loadSong() {
  initNav();

  const container = document.getElementById('songContent');
  if (!container) return;

  const songId = new URLSearchParams(window.location.search).get('id');
  if (!songId) {
    container.innerHTML = emptyState('🎵', 'Wimbo haujapatikana', 'Rudi explore na uchague wimbo mwingine.', '<a href="/explore.html" class="btn-gold btn-sm">Rudi Explore</a>');
    return;
  }

  const currentUser = await requireAuth();

  try {
    const song = await apiGet(`/songs/${encodeURIComponent(songId)}`, Boolean(currentUser));
    setPageTitle(song.title);

    const canPlay = Boolean(song.final_mix_url || song.backing_track_url);
    const cover = song.cover_art_url
      ? `<img class="detail-cover" src="${escapeHtml(song.cover_art_url)}" alt="Cover art for ${escapeHtml(song.title || 'song')}">`
      : `<div class="detail-cover detail-cover-fallback" aria-hidden="true">${GENRE_EMOJI[song.genre] || '🎵'}</div>`;

    const keywords = (song.keywords || []).slice(0, 5)
      .map((k) => `<span class="pill green">${escapeHtml(k)}</span>`).join('');

    container.innerHTML = `
      <div class="detail-grid">
        <aside class="panel detail-media">
          ${cover}
          <div class="detail-player">
            ${canPlay
              ? `<audio id="songAudio" controls preload="metadata" src="${escapeHtml(song.final_mix_url || song.backing_track_url)}"></audio>`
              : `<div class="notice" style="width:100%">Ingia ili kusikiliza wimbo huu.</div>`}
          </div>
          <div class="action-row" style="margin-top:14px">
            <button id="voteBtn" type="button" class="btn-secondary" aria-pressed="${Boolean(song.liked)}">
              <span id="voteLabel">${song.liked ? '▲ Umeshapiga kura' : '△ Piga kura'}</span>
              <span class="pill gold" id="voteCount">${formatNumber(song.votes_count || 0)}</span>
            </button>
            <button id="bookmarkBtn" type="button" class="btn-secondary">${song.bookmarked ? '★ Saved' : '☆ Save'}</button>
            <button id="shareBtn" type="button" class="btn-ghost">Share</button>
          </div>
          <div class="card-stats" style="margin-top:14px">
            <span>▶ ${formatNumber(song.plays_count || 0)} plays</span>
            <span>💬 ${formatNumber(song.comments_count || 0)} comments</span>
          </div>
        </aside>

        <div class="detail-body">
          <header>
            <a href="/explore.html" class="section-link">← Explore</a>
            <div class="detail-topline" style="margin-top:16px">
              <span class="eyebrow">Song · ${escapeHtml(GENRE_LABELS[song.genre] || song.genre || 'Music')}</span>
              ${song.created_at ? `<span class="pill">${formatDate(song.created_at)}</span>` : ''}
            </div>
            <h1 class="detail-title">${escapeHtml(song.title || 'Untitled song')}</h1>
            <p class="detail-byline">
              by <b>${escapeHtml(song.user?.username || 'creator')}</b>
              ${song.user?.region ? ` · ${escapeHtml(song.user.region)}` : ''}
              ${song.bpm ? ` · ${song.bpm} BPM` : ''}
            </p>
            <div class="detail-meta">
              <span class="pill gold">${escapeHtml(GENRE_LABELS[song.genre] || song.genre || 'Song')}</span>
              ${keywords}
            </div>
          </header>

          <section class="lyric-block">
            <h3>Chorus · Harusi</h3>
            <p>${escapeHtml(song.lyrics_chorus || 'Lyrics hazipo bado.')}</p>
          </section>

          <section class="lyric-block">
            <h3>Verse · Aya</h3>
            <p>${escapeHtml(song.lyrics_verse || 'Lyrics hazipo bado.')}</p>
          </section>

          ${song.historical_fact ? `<div class="notice"><strong>Ukweli wa Historia:</strong> ${escapeHtml(song.historical_fact)}</div>` : ''}

          <section class="panel" aria-label="Comments">
            <div class="row-between">
              <div>
                <span class="eyebrow">Community</span>
                <h2 style="font-size:1.3rem;margin-top:4px">Maoni</h2>
              </div>
              <span class="muted2 text-sm font-mono">${formatNumber((song.comments || []).length)} visible</span>
            </div>

            <div class="form-stack" style="margin-top:16px">
              <label class="sr-only" for="commentBody">Andika maoni</label>
              <textarea id="commentBody" class="input" placeholder="Andika maoni yako..." rows="3"></textarea>
              <div class="row-between">
                <span class="help">Kuwa na heshima. Support creators.</span>
                <button id="commentBtn" type="button" class="btn-primary btn-sm">Tuma</button>
              </div>
            </div>

            <div class="divider"></div>

            <div id="commentsList" class="list">
              ${(song.comments || []).length
                ? song.comments.map((c) => `
                    <div class="comment">
                      <div class="row-between">
                        <span class="who">${escapeHtml(c.username || 'user')}</span>
                        <span class="when">${formatDate(c.created_at)}</span>
                      </div>
                      <div class="body">${escapeHtml(c.body)}</div>
                    </div>`).join('')
                : emptyState('💬', 'Bado hakuna maoni', 'Kuwa wa kwanza kumpa creator feedback.')}
            </div>
          </section>
        </div>
      </div>`;

    const audio = document.getElementById('songAudio');
    let counted = false;
    audio?.addEventListener('play', async () => {
      if (counted) return;
      counted = true;
      try { await apiPost(`/songs/${encodeURIComponent(songId)}/play`, {}); } catch {}
    });

    const voteBtn = document.getElementById('voteBtn');
    voteBtn?.addEventListener('click', async () => {
      try {
        const r = await apiPost('/vote', { song_id: songId }, true);
        const label = document.getElementById('voteLabel');
        const count = document.getElementById('voteCount');
        const current = Number((count?.textContent || '0').replace(/,/g, '')) || song.votes_count || 0;
        const next = r.voted ? current + 1 : Math.max(0, current - 1);
        if (label) label.textContent = r.voted ? '▲ Umeshapiga kura' : '△ Piga kura';
        if (count) count.textContent = formatNumber(next);
        voteBtn.setAttribute('aria-pressed', String(Boolean(r.voted)));
        toast(r.voted ? 'Kura imeongezwa' : 'Kura imeondolewa');
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    document.getElementById('bookmarkBtn')?.addEventListener('click', async (e) => {
      try {
        const r = await apiPost('/bookmarks', { song_id: songId }, true);
        e.currentTarget.textContent = r.bookmarked ? '★ Saved' : '☆ Save';
        toast(r.bookmarked ? 'Imehifadhiwa' : 'Imeondolewa kwenye saved');
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    document.getElementById('shareBtn')?.addEventListener('click', () => shareLink(song.title, location.href));

    document.getElementById('commentBtn')?.addEventListener('click', async () => {
      const bodyInput = document.getElementById('commentBody');
      const body = bodyInput.value.trim();
      if (!body) return toast('Andika maoni kwanza', 'error');
      try {
        const c = await apiPost(`/songs/${encodeURIComponent(songId)}/comments`, { body }, true);
        const list = document.getElementById('commentsList');
        list.querySelector('.empty')?.remove();
        list.insertAdjacentHTML('afterbegin', `
          <div class="comment">
            <div class="row-between">
              <span class="who">${escapeHtml(c.username || getCurrentUser()?.username || 'you')}</span>
              <span class="when">sasa hivi</span>
            </div>
            <div class="body">${escapeHtml(c.body)}</div>
          </div>`);
        bodyInput.value = '';
        toast('Maoni yametumwa');
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  } catch (err) {
    console.error(err);
    container.innerHTML = emptyState('⚠️', 'Imeshindikana kupakia wimbo', err.message);
  }
})();
