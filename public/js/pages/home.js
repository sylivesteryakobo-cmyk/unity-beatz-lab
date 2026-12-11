/* ============================================================
   Unity Beatz Lab — Home page
   ============================================================ */
(async function loadHome() {
  initNav();

  const trendingEl = document.getElementById('trendingSongs');
  const latestEl = document.getElementById('latestSongs');
  const beatsEl = document.getElementById('topBeats');
  const challengesEl = document.getElementById('homeChallenges');

  const skeleton = (count, variant = 'song') =>
    Array.from({ length: count }, () => `
      <article class="panel ${variant}-card" aria-hidden="true">
        <div class="skeleton skeleton-media"></div>
        <div class="skeleton skeleton-line" style="width:70%"></div>
        <div class="skeleton skeleton-line" style="width:45%"></div>
        <div class="skeleton skeleton-line" style="width:55%;margin-top:auto"></div>
      </article>`).join('');

  trendingEl.innerHTML = skeleton(3);
  latestEl.innerHTML = skeleton(3);
  beatsEl.innerHTML = skeleton(3, 'beat');
  challengesEl.innerHTML = skeleton(2, 'challenge');

  try {
    const data = await apiGet('/feed/home');
    const stats = data.stats || {};

    document.getElementById('statCreators').textContent = formatNumber(stats.creators || 0);
    document.getElementById('statSongs').textContent = formatNumber(stats.songs || 0);
    document.getElementById('statBeats').textContent = formatNumber(stats.beats || 0);
    document.getElementById('statPlays').textContent = formatNumber(stats.plays || 0);

    trendingEl.innerHTML = (data.trending_songs || []).map((song) => songCardHTML(song)).join('')
      || emptyState('🎧', 'Hakuna nyimbo bado', 'Kuwa wa kwanza kuunda wimbo kwenye studio.', '<a href="/create.html" class="btn-gold btn-sm">Unda wimbo</a>');

    latestEl.innerHTML = (data.latest_songs || []).map((song) => songCardHTML(song)).join('')
      || emptyState('✨', 'No songs yet', 'Fresh drops will appear here as creators publish.');

    beatsEl.innerHTML = (data.top_beats || []).map((beat) => beatCardHTML(beat)).join('')
      || emptyState('🎹', 'Hakuna beats bado', 'Weka beat yako sokoni na uanze kupata wateja.', '<a href="/upload-beat.html" class="btn-gold btn-sm">Upload beat</a>');

    challengesEl.innerHTML = (data.challenges || []).map((ch) => challengeCardHTML(ch)).join('')
      || emptyState('🏆', 'Challenges zitaonekana hapa', 'Weekly themes and creator prizes are coming soon.');
  } catch (err) {
    console.error(err);
    trendingEl.innerHTML = emptyState('⚠️', 'Imeshindikana kupakia data', 'Hakikisha backend inafanya kazi na database imeunganishwa.');
    latestEl.innerHTML = '';
    beatsEl.innerHTML = '';
    challengesEl.innerHTML = '';
  }
})();
