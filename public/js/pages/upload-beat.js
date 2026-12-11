/* ============================================================
   Unity Beatz Lab — Upload beat
   ============================================================ */
(async function initUploadBeat() {
  initNav();

  const user = await requireAuth();
  if (!user) {
    toast('Ingia kwanza ili kupakia beat', 'error');
    setTimeout(() => { location.href = '/login.html'; }, 800);
    return;
  }

  const audioInput = document.getElementById('audio');
  const coverInput = document.getElementById('cover');
  const audioPreview = document.getElementById('audioPreview');
  const previewBox = document.getElementById('previewBox');
  const status = document.getElementById('uploadStatus');
  const btn = document.getElementById('uploadBtn');

  const previewCover = document.getElementById('previewCover');
  const previewTitle = document.getElementById('previewTitle');
  const previewMeta = document.getElementById('previewMeta');
  const previewPrice = document.getElementById('previewPrice');
  const previewLicense = document.getElementById('previewLicense');
  const previewMood = document.getElementById('previewMood');

  let coverObjectUrl = null;

  function updatePreview() {
    const title = document.getElementById('title').value.trim();
    const genre = document.getElementById('genre').value;
    const bpm = document.getElementById('bpm').value.trim();
    const key = document.getElementById('musical_key').value.trim();
    const mood = document.getElementById('mood').value.trim();
    const price = parseInt(document.getElementById('price_tzs').value || '0', 10) || 0;
    const license = document.getElementById('license_type').value;

    previewTitle.textContent = title || 'Your beat title';
    previewMeta.textContent = `${GENRE_LABELS[genre] || genre} · ${bpm || '—'} BPM · ${key || '—'}`;
    previewPrice.textContent = formatTZS(price);
    previewLicense.textContent = license;
    previewMood.textContent = mood || 'Mood';

    if (!coverObjectUrl) {
      previewCover.style.backgroundImage = '';
      previewCover.textContent = GENRE_EMOJI[genre] || '🎹';
    }
  }

  ['title', 'genre', 'bpm', 'musical_key', 'mood', 'price_tzs', 'license_type'].forEach((id) => {
    const el = document.getElementById(id);
    el?.addEventListener('input', updatePreview);
    el?.addEventListener('change', updatePreview);
  });

  audioInput.addEventListener('change', () => {
    const f = audioInput.files?.[0];
    if (!f) return;
    audioPreview.src = URL.createObjectURL(f);
    previewBox.style.display = 'block';
    status.textContent = `${f.name} · ${(f.size / (1024 * 1024)).toFixed(1)} MB`;
  });

  coverInput.addEventListener('change', () => {
    const f = coverInput.files?.[0];
    if (!f) return;
    if (coverObjectUrl) URL.revokeObjectURL(coverObjectUrl);
    coverObjectUrl = URL.createObjectURL(f);
    previewCover.style.backgroundImage = `url("${coverObjectUrl}")`;
    previewCover.style.backgroundSize = 'cover';
    previewCover.style.backgroundPosition = 'center';
    previewCover.textContent = '';
  });

  btn.addEventListener('click', async () => {
    const title = document.getElementById('title').value.trim();
    const description = document.getElementById('description').value.trim();
    const genre = document.getElementById('genre').value;
    const mood = document.getElementById('mood').value.trim();
    const bpm = parseInt(document.getElementById('bpm').value || '0', 10) || null;
    const musical_key = document.getElementById('musical_key').value.trim();
    const price_tzs = parseInt(document.getElementById('price_tzs').value || '0', 10) || 0;
    const license_type = document.getElementById('license_type').value;
    const tags = document.getElementById('tags').value.split(',').map((s) => s.trim()).filter(Boolean);
    const audioFile = audioInput.files?.[0];
    const coverFile = coverInput.files?.[0];

    if (!title) return toast('Jina la beat linahitajika', 'error');
    if (!audioFile) return toast('Chagua faili la audio', 'error');

    btn.disabled = true;
    btn.textContent = 'Inapakia...';
    status.textContent = 'Inapakia audio...';

    try {
      const upAudio = await apiUpload(audioFile, 'beat', true);
      let coverUrl = null;
      if (coverFile) {
        status.textContent = 'Inapakia cover...';
        const upCover = await apiUpload(coverFile, 'cover', true);
        coverUrl = upCover.url;
      }
      status.textContent = 'Inahifadhi beat...';
      const beat = await apiPost('/beats', {
        title,
        description,
        genre,
        mood,
        bpm,
        musical_key,
        price_tzs,
        license_type,
        tags,
        audio_preview_url: upAudio.url,
        cover_art_url: coverUrl,
      }, true);
      toast('Beat imechapishwa!');
      location.href = `/beat.html?id=${encodeURIComponent(beat.id)}`;
    } catch (e) {
      console.error(e);
      toast(e.message, 'error');
      status.textContent = e.message;
    } finally {
      btn.disabled = false;
      btn.textContent = 'Chapisha Beat';
    }
  });

  updatePreview();
})();
