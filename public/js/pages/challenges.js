/* ============================================================
   Unity Beatz Lab — Challenges list
   ============================================================ */
(async function loadChallenges() {
  initNav();

  const root = document.getElementById('challengesList');
  if (!root) return;

  root.innerHTML = Array.from({ length: 4 }, () => `
    <article class="panel challenge-card" aria-hidden="true">
      <div class="skeleton skeleton-line" style="width:35%"></div>
      <div class="skeleton skeleton-line" style="width:80%"></div>
      <div class="skeleton skeleton-line" style="width:95%"></div>
      <div class="skeleton skeleton-line" style="width:60%;margin-top:auto"></div>
    </article>`).join('');

  try {
    const items = await apiGet('/challenges');
    if (!items.length) {
      root.innerHTML = emptyState('🏆', 'Hakuna challenge kwa sasa', 'Challenges mpya zitaonekana hapa. Karibu tena hivi karibuni.');
      return;
    }
    root.innerHTML = items.map((ch) => challengeCardHTML(ch)).join('');
  } catch (e) {
    root.innerHTML = emptyState('⚠️', 'Imeshindikana kupakia challenges', e.message);
  }
})();
