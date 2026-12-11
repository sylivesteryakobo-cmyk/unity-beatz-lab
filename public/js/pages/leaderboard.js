/* ============================================================
   Unity Beatz Lab — Leaderboard
   ============================================================ */
(async function loadLeaderboard() {
  initNav();

  const list = document.getElementById('leaderboard-list');
  if (!list) return;

  list.innerHTML = Array.from({ length: 8 }, () => `
    <div class="rank-row" aria-hidden="true">
      <div class="skeleton" style="width:44px;height:44px;border-radius:13px;flex-shrink:0"></div>
      <div class="rank-info">
        <div class="skeleton skeleton-line" style="width:55%"></div>
        <div class="skeleton skeleton-line" style="width:30%;margin-top:6px"></div>
      </div>
      <div class="skeleton" style="width:42px;height:34px;border-radius:10px"></div>
    </div>`).join('');

  try {
    const data = await apiGet('/songs?limit=50');
    const songs = data.songs || [];

    if (!songs.length) {
      list.innerHTML = emptyState('🎵', 'Bado hakuna nyimbo', 'Kuwa wa kwanza kuchapisha na kuanza kupanda leaderboard.', '<a href="/create.html" class="btn-gold btn-sm">Unda Wimbo</a>');
      return;
    }

    list.innerHTML = songs.map((song, idx) => `
      <a href="/song.html?id=${encodeURIComponent(song.id)}" class="rank-row">
        <span class="rank-num" aria-label="Rank ${idx + 1}">${idx + 1}</span>
        <span class="rank-info">
          <span class="rank-title">${escapeHtml(song.title || 'Untitled song')}</span>
          <span class="rank-sub">
            <span>${escapeHtml(song.user?.username || 'Anonymous')}</span>
            <span aria-hidden="true">·</span>
            <span class="genre-pill">${escapeHtml(GENRE_LABELS[song.genre] || song.genre || 'Song')}</span>
            ${song.created_at ? `<span class="text-xs">${formatDate(song.created_at)}</span>` : ''}
          </span>
        </span>
        <span class="rank-votes">
          <b>${formatNumber(song.votes_count || 0)}</b>
          <span>kura</span>
        </span>
      </a>`).join('');
  } catch (err) {
    console.error(err);
    list.innerHTML = emptyState('⚠️', 'Hitilafu katika kupakia nyimbo', 'Jaribu tena baadaye.', '<button onclick="location.reload()" class="btn-secondary btn-sm" type="button">Jaribu tena</button>');
  }
})();
