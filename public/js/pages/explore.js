/* ============================================================
   Unity Beatz Lab — Explore songs
   ============================================================ */
(async function loadExplore() {
  initNav();

  const grid = document.getElementById('songsGrid');
  const resultCount = document.getElementById('resultCount');
  const q = document.getElementById('q');
  const genre = document.getElementById('genre');
  const sort = document.getElementById('sort');
  const params = new URLSearchParams(location.search);

  if (params.get('q')) q.value = params.get('q');
  if (params.get('genre')) genre.value = params.get('genre');
  if (params.get('sort')) sort.value = params.get('sort');

  function showSkeletons() {
    grid.innerHTML = Array.from({ length: 6 }, () => `
      <article class="panel song-card" aria-hidden="true">
        <div class="skeleton skeleton-media"></div>
        <div class="skeleton skeleton-line" style="width:70%"></div>
        <div class="skeleton skeleton-line" style="width:45%"></div>
        <div class="skeleton skeleton-line" style="width:55%;margin-top:auto"></div>
      </article>`).join('');
  }

  async function load() {
    const p = new URLSearchParams();
    if (q.value.trim()) p.set('q', q.value.trim());
    if (genre.value) p.set('genre', genre.value);
    if (sort.value) p.set('sort', sort.value);
    history.replaceState(null, '', `/explore.html${p.toString() ? `?${p}` : ''}`);

    showSkeletons();
    if (resultCount) resultCount.textContent = 'Inatafuta...';

    try {
      const data = await apiGet(`/songs?${p.toString()}`);
      const songs = data.songs || [];
      if (resultCount) {
        resultCount.textContent = `${formatNumber(songs.length)} song${songs.length === 1 ? '' : 's'} found`;
      }
      if (!songs.length) {
        grid.innerHTML = emptyState('🔍', 'Hakuna matokeo', 'Jaribu neno lingine au filter tofauti.');
        return;
      }
      grid.innerHTML = songs.map((song) => songCardHTML(song)).join('');
    } catch (e) {
      if (resultCount) resultCount.textContent = 'Imeshindikana';
      grid.innerHTML = emptyState('⚠️', 'Imeshindikana kupakia nyimbo', e.message);
    }
  }

  document.getElementById('searchBtn').addEventListener('click', load);
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter') load(); });
  genre.addEventListener('change', load);
  sort.addEventListener('change', load);
  load();
})();
