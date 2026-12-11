/* ============================================================
   Unity Beatz Lab — Beat marketplace
   ============================================================ */
(async function loadBeats() {
  initNav();

  const grid = document.getElementById('beatsGrid');
  const resultCount = document.getElementById('resultCount');
  const q = document.getElementById('q');
  const genre = document.getElementById('genre');
  const sort = document.getElementById('sort');
  const maxPrice = document.getElementById('maxPrice');

  function showSkeletons() {
    grid.innerHTML = Array.from({ length: 6 }, () => `
      <article class="panel beat-card" aria-hidden="true">
        <div class="skeleton skeleton-media"></div>
        <div class="skeleton skeleton-line" style="width:65%"></div>
        <div class="skeleton skeleton-line" style="width:40%"></div>
        <div class="skeleton skeleton-line" style="width:55%;margin-top:auto"></div>
      </article>`).join('');
  }

  async function load() {
    const p = new URLSearchParams();
    if (q.value.trim()) p.set('q', q.value.trim());
    if (genre.value) p.set('genre', genre.value);
    if (sort.value) p.set('sort', sort.value);
    if (maxPrice.value !== '') p.set('max_price', maxPrice.value);

    showSkeletons();
    if (resultCount) resultCount.textContent = 'Inatafuta...';

    try {
      const data = await apiGet(`/beats?${p.toString()}`);
      const beats = data.beats || [];
      if (resultCount) {
        resultCount.textContent = `${formatNumber(beats.length)} beat${beats.length === 1 ? '' : 's'} available`;
      }
      if (!beats.length) {
        grid.innerHTML = emptyState('🎛️', 'Hakuna beats kwa filter hii', 'Badilisha filters au uwe wa kwanza kuweka beat.', '<a href="/upload-beat.html" class="btn-gold btn-sm">Upload beat</a>');
        return;
      }
      grid.innerHTML = beats.map((beat) => beatCardHTML(beat, { showDesc: true })).join('');
    } catch (e) {
      if (resultCount) resultCount.textContent = 'Imeshindikana';
      grid.innerHTML = emptyState('⚠️', 'Imeshindikana kupakia beats', e.message);
    }
  }

  document.getElementById('searchBtn').addEventListener('click', load);
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter') load(); });
  [genre, sort, maxPrice].forEach((el) => el.addEventListener('change', load));
  load();
})();
