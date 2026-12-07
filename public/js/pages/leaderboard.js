/* ============================================================
   Unity Beatz Lab â€“ Leaderboard Page
   ============================================================ */

(async function loadLeaderboard() {
  const list = document.getElementById('leaderboard-list');
  if (!list) return;

  await requireAuth();

  try {
    const headers = getToken() ? authHeaders() : {};
    const res = await fetch('/api/songs?limit=50', { headers });
    const data = await res.json();
    const songs = data.songs || [];

    if (songs.length === 0) {
      list.innerHTML = `
        <div class="card text-center py-16 text-mchanga/30">
          <p style="font-size:2.25rem;margin-bottom:12px">ðŸŽµ</p>
          <p>Bado hakuna nyimbo. Kuwa wa kwanza!</p>
          <a href="/create.html" class="btn-primary mt-6 inline-flex" style="display:inline-flex">Unda Wimbo</a>
        </div>`;
      return;
    }

    let html = '';
    songs.forEach((song, idx) => {
      const rankClass = idx === 0 ? 'bg-dhahabu text-usiku' : idx === 1 ? 'text-mchanga' : idx === 2 ? 'text-orange-300' : 'text-mchanga/40';
      const rankBg = idx === 0 ? 'background:var(--color-dhahabu)' : idx === 1 ? 'background:rgba(245,230,200,0.2)' : idx === 2 ? 'background:rgba(194,65,0,0.3)' : 'background:var(--color-elevated)';

      html += `
        <a href="/song.html?id=${song.id}" class="card flex items-center gap-4 hover:border-kijani/40 transition-colors no-underline">
          <div style="width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:'Ubuntu',system-ui,sans-serif;font-weight:700;flex-shrink:0;${rankBg};color:${idx === 0 ? 'var(--color-usiku)' : idx === 1 ? 'var(--color-mchanga)' : idx === 2 ? '#fdba74' : 'rgba(245,230,200,0.4)'}">${idx + 1}</div>
          <div class="flex-1 min-w-0">
            <p class="font-display font-semibold text-mchanga truncate">${song.title}</p>
            <div class="flex items-center gap-2 mt-0.5">
              <span class="text-xs text-mchanga/40">${song.user?.username || 'Anonymous'}</span>
              <span class="text-mchanga/20">Â·</span>
              <span class="genre-pill text-xs py-0.5">${GENRE_LABELS[song.genre] || song.genre}</span>
            </div>
          </div>
          <div class="flex flex-col items-center flex-shrink-0">
            <span class="font-display font-bold text-kijani-light text-lg">${song.votes_count}</span>
            <span class="text-xs text-mchanga/30">kura</span>
          </div>
        </a>`;
    });

    list.innerHTML = html;
  } catch (err) {
    console.error(err);
    list.innerHTML = `
      <div class="card text-center py-16 text-mchanga/30">
        <p>Hitilafu katika kupakia nyimbo. Jaribu tena baadaye.</p>
        <button onclick="location.reload()" class="btn-ghost mt-4">Jaribu tena</button>
      </div>`;
  }
})();

