/* ============================================================
   Unity Beatz Lab — AI creation studio
   ============================================================ */
let step = 'genre';
let genre = 'bongo_flava';
let language = 'sw_en';
let keywords = [];
let lyrics = null;
let beat = null;
let mixedBlob = null;
let mixedUrl = null;
let vocalBlob = null;

(function restoreSession() {
  const saved = sessionStorage.getItem('ubl_create_session');
  if (saved) {
    try {
      const s = JSON.parse(saved);
      if (s.genre) genre = s.genre;
      if (s.language) language = s.language;
      if (s.keywords) keywords = s.keywords;
      if (s.lyrics) lyrics = s.lyrics;
      if (s.beat) beat = s.beat;
      if (s.step && ((s.lyrics && s.beat) || s.step !== 'studio')) step = s.step;
    } catch {}
  }
})();

function saveSession() {
  sessionStorage.setItem('ubl_create_session', JSON.stringify({ step, genre, language, keywords, lyrics, beat }));
}
function clearSession() { sessionStorage.removeItem('ubl_create_session'); }

const LOADING_MESSAGES = [
  'Tunatengeneza wazo lako... 🎧',
  'Tunapika beat yako... 🎶',
  'AI inaandika mistari... ✍️',
  'Tunachanganya ladha ya Tanzania... 🥁',
  'Karibu tayari... ⚡',
];
const PROVERBS = [
  '"Umoja ni nguvu, utengano ni udhaifu."',
  '"Kila ndege huruka kwa mbawa zake."',
  '"Haba na haba hujaza kibaba."',
];

const recorder = new VocalRecorder();
let messageInterval = null;
let recordState = 'idle';
let recordSecs = 0;
let recordTimer = null;

function render() {
  const container = document.getElementById('createContent');
  if (!container) return;
  const html = step === 'genre' ? renderGenreStep()
    : step === 'keywords' ? renderKeywordsStep()
    : step === 'generating' ? renderGeneratingStep()
    : renderStudioStep();
  container.innerHTML = html;
  attachEvents();
  updateProgress();
  saveSession();
}

function updateProgress() {
  const pct = { genre: 25, keywords: 50, generating: 75, studio: 100 }[step] || 25;
  const fill = document.getElementById('progressFill');
  const bar = document.getElementById('progressBar');
  if (fill) fill.style.width = `${pct}%`;
  if (bar) bar.setAttribute('aria-valuenow', String(pct));
}

function stepperHTML() {
  const items = [
    ['genre', 'Vibe'],
    ['keywords', 'Maneno'],
    ['generating', 'AI'],
    ['studio', 'Studio'],
  ];
  const order = items.map(([key]) => key);
  const current = order.indexOf(step);
  return `<div class="stepper">${items.map(([key, label], i) => `
    <span class="step-pill ${key === step ? 'is-active' : i < current ? 'is-done' : ''}">
      <span aria-hidden="true">${i < current ? '✓' : i + 1}</span>${label}
    </span>`).join('')}</div>`;
}

function renderGenreStep() {
  const buttons = Object.entries(GENRE_LABELS).map(([key, label]) => `
    <button type="button" class="choice-card ${key === genre ? 'is-selected' : ''}" data-genre="${key}" aria-pressed="${key === genre}">
      <span class="choice-emoji" aria-hidden="true">${GENRE_EMOJI[key]}</span>
      <span class="choice-info">
        <span class="choice-title">${label}</span>
        <span class="choice-sub">${GENRE_DESC[key]}</span>
      </span>
      <span class="choice-bpm">${GENRE_BPM[key]} BPM</span>
    </button>`).join('');

  const langs = [
    ['sw', 'Kiswahili'],
    ['en', 'English'],
    ['sw_en', 'Mix'],
  ].map(([value, label]) => `
    <button type="button" class="lang-btn ${language === value ? 'is-active' : ''}" data-lang="${value}" aria-pressed="${language === value}">${label}</button>`).join('');

  return `<div class="form-stack" style="gap:32px">
    ${stepperHTML()}
    <header class="step-head">
      <span class="eyebrow">Hatua 1 ya 3</span>
      <h1>Chagua vibe yako</h1>
      <p>AI itakuandalia beat na lyrics kulingana na style yako. Unaweza kubadilisha kila kitu baadaye.</p>
    </header>

    <div class="choice-grid" role="group" aria-label="Choose a genre">${buttons}</div>

    <div>
      <p class="input-label" style="margin-bottom:10px">Lugha ya maneno</p>
      <div class="segmented" role="group" aria-label="Lyrics language">${langs}</div>
    </div>

    <div class="action-split">
      <button type="button" id="nextToKeywords" class="btn-gold btn-lg">Endelea →</button>
    </div>
  </div>`;
}

function renderKeywordsStep() {
  const chips = UNITY_KEYWORDS.map((kw) => {
    const selected = keywords.includes(kw);
    const disabled = !selected && keywords.length >= 3;
    return `<button type="button" class="kw-chip chip ${selected ? 'is-selected' : ''}" data-kw="${escapeHtml(kw)}" aria-pressed="${selected}" ${disabled ? 'disabled' : ''}>${escapeHtml(kw)}</button>`;
  }).join('');

  return `<div class="form-stack" style="gap:32px">
    ${stepperHTML()}
    <header class="step-head">
      <span class="eyebrow">Hatua 2 ya 3</span>
      <h1>Chagua maneno ya wimbo</h1>
      <p>Chagua hadi maneno 3. AI itayatumia kwenye lyrics na kuunganisha na historia ya Muungano.</p>
    </header>

    <div class="chip-grid">${chips}</div>

    ${keywords.length ? `<div class="selection-bar">
      <span class="eyebrow">Umechagua</span>
      ${keywords.map((k) => `<span class="pill green">${escapeHtml(k)}</span>`).join('')}
      <span class="muted2 text-xs font-mono" style="margin-left:auto">${keywords.length}/3</span>
    </div>` : ''}

    <div class="action-split">
      <button type="button" id="backToGenre" class="btn-ghost btn-lg">← Rudi</button>
      <button type="button" id="generateBtn" class="btn-gold btn-lg" ${keywords.length === 0 ? 'disabled' : ''}>Tengeneza Wimbo ✨</button>
    </div>
  </div>`;
}

function renderGeneratingStep() {
  return `<div class="generating" role="status" aria-live="polite">
    <div class="orb" aria-hidden="true">🎵</div>
    <div class="gen-wave" id="gen-waveform" aria-hidden="true"></div>
    <div class="gen-copy">
      <strong id="loadingMsg">${LOADING_MESSAGES[0]}</strong>
      <span>Mara ya kwanza inaweza kuchukua sekunde 30–60</span>
    </div>
    <blockquote class="proverb">${PROVERBS[Math.floor(Math.random() * PROVERBS.length)]}</blockquote>
  </div>`;
}

function renderStudioStep() {
  if (!lyrics || !beat) return '';
  const user = getCurrentUser();
  const challengeId = new URLSearchParams(location.search).get('challenge');

  return `<div class="studio-grid pb-20">
    <header class="step-head" style="margin-bottom:6px">
      <span class="eyebrow">Studio</span>
      <h1 style="font-size:clamp(1.8rem,4vw,2.6rem)">${escapeHtml(lyrics.suggested_title || 'Wimbo Mpya')}</h1>
      <div class="detail-meta">
        <span class="pill gold">${GENRE_LABELS[genre] || genre}</span>
        ${keywords.map((kw) => `<span class="pill green">${escapeHtml(kw)}</span>`).join('')}
      </div>
      ${challengeId ? `<p class="help" style="margin-top:10px">Challenge mode: ukichapisha, wimbo utaweza kuwasilishwa kwenye challenge.</p>` : ''}
    </header>

    <section class="panel studio-card">
      <div class="studio-card-head">
        <span class="eyebrow">Beat yako</span>
        <span class="pill green">AI generated</span>
      </div>
      <div class="audio-shell"><audio controls preload="metadata" src="${escapeHtml(beat.audio_url)}"></audio></div>
      <p class="prompt-note">${escapeHtml(beat.prompt_used || 'Generated from your selected genre.')}</p>
    </section>

    <section class="panel studio-card">
      <div class="studio-card-head">
        <span class="eyebrow">Lyrics editor</span>
        <span class="pill">Editable</span>
      </div>

      <div class="form-stack">
        <div>
          <div class="row-between" style="margin-bottom:8px">
            <label class="input-label" for="editChorus" style="margin:0">Harusi (Chorus)</label>
            <button type="button" id="enhanceHookBtn" class="btn-secondary btn-sm">AI Enhance Hook</button>
          </div>
          <textarea id="editChorus" rows="4" class="input font-mono text-sm">${escapeHtml(lyrics.chorus || '')}</textarea>
        </div>

        <div>
          <label class="input-label" for="editVerse" style="margin-bottom:8px">Aya (Verse)</label>
          <textarea id="editVerse" rows="8" class="input font-mono text-sm">${escapeHtml(lyrics.verse || '')}</textarea>
        </div>

        <div class="input-group">
          <label class="input-label" for="songTitle">Jina la wimbo</label>
          <input id="songTitle" class="input" value="${escapeHtml(lyrics.suggested_title || '')}" />
        </div>
      </div>
    </section>

    ${lyrics.historical_fact ? `<section class="panel card-gold">
      <span class="eyebrow" style="color:var(--gold-bright)">Ukweli wa Historia</span>
      <p class="muted" style="margin-top:8px;line-height:1.75">${escapeHtml(lyrics.historical_fact)}</p>
    </section>` : ''}

    <section class="panel studio-card">
      <div class="studio-card-head">
        <span class="eyebrow">Rekodi sauti yako</span>
        <span class="pill">Browser mic</span>
      </div>
      <div id="recorderControls">
        <div class="record-panel">
          <span class="record-dot" aria-hidden="true"></span>
          <p class="muted" style="font-size:.9rem">Rekodi vocals, tutachanganya na beat yako automatically.</p>
          <button type="button" id="startRecordBtn" class="btn-primary btn-lg">🎙️ Anza Kurekodi</button>
        </div>
      </div>
      <div id="mixResult"></div>
      <p class="help">Tip: tumia earphones ili kuepuka echo. Unaweza kuchapisha hata bila recording.</p>
    </section>

    <section class="panel studio-card">
      <div class="publish-row">
        <button type="button" id="saveDraftBtn" class="btn-secondary btn-lg">Hifadhi local</button>
        <button type="button" id="publishBtn" class="btn-gold btn-lg">${user ? '🚀 Chapisha Wimbo' : '🚀 Ingia kisha Chapisha'}</button>
      </div>
      <p class="help" style="margin-top:10px">Unaweza kuhariri title, lyrics na mix kabla ya kuchapisha. Publishing hufanya wimbo uonekane kwa community.</p>
    </section>
  </div>`;
}

function attachEvents() {
  if (step === 'genre') {
    document.querySelectorAll('.genre-option, .choice-card[data-genre]').forEach((btn) => {
      btn.addEventListener('click', () => { genre = btn.dataset.genre; render(); });
    });
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => { language = btn.dataset.lang; render(); });
    });
    document.getElementById('nextToKeywords')?.addEventListener('click', () => { step = 'keywords'; render(); });
  }

  if (step === 'keywords') {
    document.querySelectorAll('.kw-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kw = btn.dataset.kw;
        if (keywords.includes(kw)) keywords = keywords.filter((k) => k !== kw);
        else if (keywords.length < 3) keywords = [...keywords, kw];
        render();
      });
    });
    document.getElementById('backToGenre')?.addEventListener('click', () => { step = 'genre'; render(); });
    document.getElementById('generateBtn')?.addEventListener('click', handleGenerate);
  }

  if (step === 'generating') {
    const wf = document.getElementById('gen-waveform');
    if (wf) {
      for (let i = 0; i < 20; i++) {
        const bar = document.createElement('div');
        bar.className = 'waveform-bar';
        bar.style.height = `${16 + Math.random() * 32}px`;
        bar.style.animationDelay = `${i * 0.07}s`;
        bar.style.animationDuration = `${0.8 + Math.random() * 0.6}s`;
        wf.appendChild(bar);
      }
    }
    let msgIdx = 0;
    const msgEl = document.getElementById('loadingMsg');
    if (messageInterval) clearInterval(messageInterval);
    messageInterval = setInterval(() => {
      msgIdx = (msgIdx + 1) % LOADING_MESSAGES.length;
      if (msgEl) msgEl.textContent = LOADING_MESSAGES[msgIdx];
    }, 2500);
  }

  if (step === 'studio') {
    document.getElementById('startRecordBtn')?.addEventListener('click', startRecording);
    document.getElementById('publishBtn')?.addEventListener('click', handlePublish);
    document.getElementById('saveDraftBtn')?.addEventListener('click', () => {
      saveSession();
      toast('Imehifadhiwa kwenye kifaa hiki');
    });
    document.getElementById('enhanceHookBtn')?.addEventListener('click', enhanceHook);
  }
}

async function handleGenerate() {
  step = 'generating';
  render();
  try {
    const [lyricsRes, beatRes] = await Promise.all([
      apiPost('/generate-lyrics', { genre, keywords, language }),
      apiPost('/generate-music', { genre }),
    ]);
    lyrics = lyricsRes;
    beat = beatRes;
    mixedBlob = null;
    mixedUrl = null;
    vocalBlob = null;
    if (messageInterval) clearInterval(messageInterval);
    step = 'studio';
    render();
    toast('Studio iko tayari!');
  } catch (err) {
    console.error(err);
    toast(err.message || 'Hitilafu imetokea. Jaribu tena.', 'error');
    if (messageInterval) clearInterval(messageInterval);
    step = 'keywords';
    render();
  }
}

async function startRecording() {
  const ok = await recorder.requestPermission();
  if (!ok) { toast('Ruhusu microphone kwanza', 'error'); return; }
  recorder.start();
  recordState = 'recording';
  recordSecs = 0;
  renderStudioRecording();
  recordTimer = setInterval(() => {
    recordSecs++;
    const t = document.getElementById('recordTimer');
    if (t) t.textContent = `${String(Math.floor(recordSecs / 60)).padStart(2, '0')}:${String(recordSecs % 60).padStart(2, '0')}`;
  }, 1000);
}

async function stopRecording() {
  if (recordTimer) clearInterval(recordTimer);
  vocalBlob = await recorder.stop();
  recorder.destroy();
  recordState = 'mixing';
  const controls = document.getElementById('recorderControls');
  if (controls) {
    controls.innerHTML = `<div class="record-panel"><div class="spinner spinner-md"></div><p class="font-mono text-sm muted">Tunachanganya sauti...</p></div>`;
  }
  try {
    mixedBlob = await mixVocalAndBeat(vocalBlob, beat.audio_url);
    mixedUrl = URL.createObjectURL(mixedBlob);
    recordState = 'done';
    if (controls) {
      controls.innerHTML = `<div class="record-panel"><span class="pill green">Mix ready</span><button type="button" id="startRecordBtn" class="btn-secondary">Rekodi tena</button></div>`;
    }
    document.getElementById('startRecordBtn')?.addEventListener('click', () => {
      recordState = 'idle';
      renderStudioRecording();
      startRecording();
    });
    const mixResult = document.getElementById('mixResult');
    if (mixResult) {
      mixResult.innerHTML = `<div class="audio-shell" style="margin-top:14px">
        <p class="eyebrow" style="margin-bottom:8px">Final mix preview</p>
        <audio controls src="${mixedUrl}"></audio>
      </div>
      <a href="${mixedUrl}" download="${(lyrics.suggested_title || 'unity-beatz-song').replace(/\s+/g, '_')}.wav" class="btn-ghost btn-block" style="margin-top:10px">Pakua WAV</a>`;
    }
    toast('Mix iko tayari!');
  } catch (e) {
    console.error(e);
    toast('Imeshindikana kuchanganya sauti. Jaribu tena.', 'error');
    recordState = 'idle';
    renderStudioRecording();
  }
}

function renderStudioRecording() {
  const c = document.getElementById('recorderControls');
  if (!c) return;
  if (recordState === 'idle') {
    c.innerHTML = `<div class="record-panel">
      <span class="record-dot" aria-hidden="true"></span>
      <p class="muted" style="font-size:.9rem">Rekodi vocals, tutachanganya na beat yako automatically.</p>
      <button type="button" id="startRecordBtn" class="btn-primary btn-lg">🎙️ Anza Kurekodi</button>
    </div>`;
    document.getElementById('startRecordBtn')?.addEventListener('click', startRecording);
  } else if (recordState === 'recording') {
    c.innerHTML = `<div class="record-panel">
      <div class="user-inline">
        <span class="record-dot" aria-hidden="true"></span>
        <span class="record-timer" id="recordTimer">00:00</span>
      </div>
      <p class="muted" style="font-size:.85rem">Inarekodi... ongea kwa uwazi.</p>
      <button type="button" id="stopRecordBtn" class="btn-danger btn-lg">■ Simamisha</button>
    </div>`;
    document.getElementById('stopRecordBtn')?.addEventListener('click', stopRecording);
  }
}

async function enhanceHook() {
  const btn = document.getElementById('enhanceHookBtn');
  const chorus = document.getElementById('editChorus')?.value || lyrics?.chorus || '';
  btn.disabled = true;
  btn.textContent = 'AI...';
  try {
    const res = await apiPost('/ai/enhance-hook', { text: chorus, genre, language });
    if (res.hook) document.getElementById('editChorus').value = res.hook;
    if (res.title && document.getElementById('songTitle')) document.getElementById('songTitle').value = res.title;
    toast('Hook imeboreshwa');
  } catch (e) {
    toast(e.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'AI Enhance Hook';
  }
}

async function handlePublish() {
  const user = await requireAuth();
  if (!user) {
    saveSession();
    toast('Ingia kwanza ili kuchapisha wimbo wako', 'error');
    setTimeout(() => { location.href = '/login.html'; }, 800);
    return;
  }
  const btn = document.getElementById('publishBtn');
  btn.disabled = true;
  btn.textContent = 'Inachapisha...';
  try {
    let finalMixUrl = null;
    let vocalUrl = null;
    if (mixedBlob) {
      const mixFile = new File([mixedBlob], `mix-${Date.now()}.wav`, { type: 'audio/wav' });
      const up = await apiUpload(mixFile, 'mix', true);
      finalMixUrl = up.url;
    }
    if (vocalBlob) {
      const vFile = new File([vocalBlob], `vocal-${Date.now()}.webm`, { type: vocalBlob.type || 'audio/webm' });
      const upv = await apiUpload(vFile, 'vocal', true);
      vocalUrl = upv.url;
    }
    const payload = {
      title: document.getElementById('songTitle')?.value?.trim() || lyrics.suggested_title || 'Wimbo Mpya',
      genre,
      language,
      keywords,
      lyrics_chorus: document.getElementById('editChorus')?.value || lyrics.chorus,
      lyrics_verse: document.getElementById('editVerse')?.value || lyrics.verse,
      historical_fact: lyrics.historical_fact || '',
      backing_track_url: beat.audio_url,
      vocal_url: vocalUrl,
      final_mix_url: finalMixUrl,
      bpm: GENRE_BPM[genre] || null,
      duration_seconds: beat.duration_seconds || 30,
      is_published: true,
    };
    const created = await apiPost('/songs', payload, true);
    const challengeId = new URLSearchParams(location.search).get('challenge');
    if (challengeId) {
      try {
        await apiPost(`/challenges/${encodeURIComponent(challengeId)}/submit`, { song_id: created.id }, true);
        toast('Wimbo umetumwa kwenye challenge!');
      } catch (e) {
        console.warn(e);
      }
    }
    toast('Wimbo umechapishwa! 🎉');
    clearSession();
    setTimeout(() => { window.location.href = `/song.html?id=${encodeURIComponent(created.id)}`; }, 700);
  } catch (err) {
    console.error(err);
    toast(err.message || 'Hitilafu imetokea. Jaribu tena.', 'error');
    btn.disabled = false;
    btn.textContent = '🚀 Chapisha Wimbo';
  }
}

initNav();
render();
