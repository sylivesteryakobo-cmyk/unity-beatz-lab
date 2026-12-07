/* Unity Beatz Lab - Create Page */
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
      if (s.step && (s.lyrics && s.beat || s.step !== 'studio')) step = s.step;
    } catch {}
  }
})();

function saveSession() { sessionStorage.setItem('ubl_create_session', JSON.stringify({ step, genre, language, keywords, lyrics, beat })); }
function clearSession() { sessionStorage.removeItem('ubl_create_session'); }

const LOADING_MESSAGES = ['Tunatengeneza wazo lako... 🎧','Tunapika beat yako... 🎶','AI inaandika mistari... ✍️','Tunachanganya ladha ya Tanzania... 🥁','Karibu tayari... ⚡'];
const PROVERBS = ['"Umoja ni nguvu, utengano ni udhaifu."','"Kila ndege huruka kwa mbawa zake."','"Haba na haba hujaza kibaba."'];
const recorder = new VocalRecorder();
let messageInterval = null;
let recordState = 'idle';
let recordSecs = 0;
let recordTimer = null;

function render() {
  const container = document.getElementById('createContent');
  if (!container) return;
  const html = step === 'genre' ? renderGenreStep() : step === 'keywords' ? renderKeywordsStep() : step === 'generating' ? renderGeneratingStep() : renderStudioStep();
  container.innerHTML = html;
  attachEvents();
  updateProgress();
  saveSession();
}
function updateProgress() { const fill = document.getElementById('progressFill'); if (fill) fill.style.width = ({genre:'25%',keywords:'50%',generating:'75%',studio:'100%'}[step]||'25%'); }

function renderGenreStep() {
  const buttons = Object.entries(GENRE_LABELS).map(([key, label]) => `
    <button class="genre-option flex items-center gap-4 p-4 rounded-2xl border transition-all duration-200 text-left w-full" data-genre="${key}" style="${key===genre?'border-color:var(--ub-green);background:rgba(31,143,95,.12);color:var(--ub-text)':'border-color:var(--ub-line);background:#171a19;color:rgba(244,239,230,.72)'}">
      <span style="font-size:1.8rem">${GENRE_EMOJI[key]}</span>
      <div class="flex-1 min-w-0"><div class="font-display font-semibold">${label}</div><div class="text-sm opacity-60 truncate">${GENRE_DESC[key]}</div></div>
      <span class="font-mono text-xs opacity-40">${GENRE_BPM[key]} BPM</span>
    </button>`).join('');
  return `<div class="flex flex-col gap-8"><div><span class="eyebrow">Hatua 1 ya 3</span><h2 class="font-display font-bold text-3xl mt-2 text-mchanga">Chagua vibe yako</h2><p class="text-mchanga/50 mt-1">AI itakuandalia beat na lyrics kulingana na style yako.</p></div><div class="flex flex-col gap-3">${buttons}</div><div><p class="text-sm text-mchanga/50 mb-3">Lugha ya maneno:</p><div class="flex gap-2"><button class="lang-btn flex-1 py-2 px-3 rounded-xl text-sm font-mono ${language==='sw'?'bg-kijani text-mchanga':'bg-usiku-elevated border border-usiku-border text-mchanga/50'}" data-lang="sw">Kiswahili</button><button class="lang-btn flex-1 py-2 px-3 rounded-xl text-sm font-mono ${language==='en'?'bg-kijani text-mchanga':'bg-usiku-elevated border border-usiku-border text-mchanga/50'}" data-lang="en">English</button><button class="lang-btn flex-1 py-2 px-3 rounded-xl text-sm font-mono ${language==='sw_en'?'bg-kijani text-mchanga':'bg-usiku-elevated border border-usiku-border text-mchanga/50'}" data-lang="sw_en">Mix</button></div></div><button class="btn-primary w-full py-4 text-lg" id="nextToKeywords">Endelea →</button></div>`;
}

function renderKeywordsStep() {
  const chips = UNITY_KEYWORDS.map(kw => { const selected = keywords.includes(kw); const disabled=!selected && keywords.length>=3; return `<button class="kw-chip px-4 py-2 rounded-full text-sm font-mono font-medium transition-all duration-150" data-kw="${escapeHtml(kw)}" style="${selected?'background:var(--ub-green);color:#fff;transform:scale(1.04)':disabled?'background:#171a19;border:1px solid #2d3230;color:rgba(244,239,230,.25);cursor:not-allowed':'background:#171a19;border:1px solid #2d3230;color:rgba(244,239,230,.68)'}">${escapeHtml(kw)}</button>`; }).join('');
  return `<div class="flex flex-col gap-8"><div><span class="eyebrow">Hatua 2 ya 3</span><h2 class="font-display font-bold text-3xl mt-2 text-mchanga">Chagua maneno ya wimbo</h2><p class="text-mchanga/50 mt-1">Chagua hadi maneno 3. AI itayatumia kwenye lyrics.</p></div><div class="flex flex-wrap gap-2">${chips}</div>${keywords.length?`<div class="card flex gap-2 flex-wrap"><span class="eyebrow self-center">Umechagua:</span>${keywords.map(k=>`<span class="pill green">${escapeHtml(k)}</span>`).join('')}</div>`:''}<div class="flex gap-3"><button class="btn-ghost flex-1" id="backToGenre">← Rudi</button><button class="btn-gold flex-[2]" id="generateBtn" ${keywords.length===0?'disabled':''}>Tengeneza Wimbo ✨</button></div></div>`;
}

function renderGeneratingStep() { return `<div class="flex-1 flex flex-col items-center justify-center gap-10 text-center"><div class="relative"><div class="animate-ping" style="width:96px;height:96px;border-radius:50%;background:rgba(31,143,95,.2);position:absolute;inset:0"></div><div style="width:96px;height:96px;border-radius:50%;background:rgba(31,143,95,.28);display:flex;align-items:center;justify-content:center;position:relative;font-size:2.5rem">🎵</div></div><div class="flex items-end gap-1.5 h-16" id="gen-waveform"></div><div class="flex flex-col gap-3"><p class="font-display font-semibold text-xl text-mchanga" id="loadingMsg">${LOADING_MESSAGES[0]}</p><p class="text-mchanga/30 text-sm font-mono">Mara ya kwanza inaweza kuchukua sekunde 30–60</p></div><blockquote class="text-mchanga/30 text-sm font-mono italic max-w-xs border-l-2" style="border-color:rgba(31,143,95,.3);padding-left:16px;text-align:left">${PROVERBS[Math.floor(Math.random()*PROVERBS.length)]}</blockquote></div>`; }

function renderStudioStep() {
  if (!lyrics || !beat) return '';
  const user = getCurrentUser();
  const challengeId = new URLSearchParams(location.search).get('challenge');
  return `<div class="flex flex-col gap-6 pb-20">
    <div><span class="eyebrow">Studio</span><h2 class="font-display font-bold text-2xl mt-1 text-mchanga">${escapeHtml(lyrics.suggested_title || 'Wimbo Mpya')}</h2><div class="flex gap-2 mt-2 flex-wrap"><span class="genre-pill">${GENRE_LABELS[genre]}</span>${keywords.map(kw=>`<span class="genre-pill text-kijani-light" style="border-color:rgba(31,143,95,.3)">${escapeHtml(kw)}</span>`).join('')}</div>${challengeId?`<p class="help" style="margin-top:8px">Challenge mode: ukichapisha, wimbo utaweza kuwasilishwa kwenye challenge.</p>`:''}</div>
    <div class="card"><p class="eyebrow mb-3">Beat yako</p><audio controls src="${escapeHtml(beat.audio_url)}" class="w-full rounded-lg"></audio><p class="text-mchanga/30 text-xs font-mono mt-2">${escapeHtml(beat.prompt_used || '')}</p></div>
    <div class="card flex flex-col gap-4">
      <div class="row-between"><p class="eyebrow">Harusi (Chorus)</p><button id="enhanceHookBtn" class="btn-secondary btn-sm">AI Enhance Hook</button></div>
      <textarea id="editChorus" rows="4" class="input-field font-mono text-sm resize-none">${escapeHtml(lyrics.chorus||'')}</textarea>
      <p class="eyebrow">Aya (Verse)</p>
      <textarea id="editVerse" rows="8" class="input-field font-mono text-sm resize-none">${escapeHtml(lyrics.verse||'')}</textarea>
      <div><label class="input-label">Jina la wimbo</label><input id="songTitle" class="input-field" value="${escapeHtml(lyrics.suggested_title||'')}" /></div>
    </div>
    <div class="card card-gold"><p class="eyebrow text-dhahabu mb-2">Ukweli wa Historia</p><p class="text-mchanga/70 text-sm leading-relaxed">${escapeHtml(lyrics.historical_fact||'')}</p></div>
    <div class="card flex flex-col gap-4 items-center"><p class="eyebrow">Rekodi sauti yako</p><div id="recorderControls" class="w-full"><button id="startRecordBtn" class="btn-primary w-full py-4 text-lg">🎙️ Anza Kurekodi</button></div><div id="mixResult" class="w-full"></div><p class="help">Tip: tumia earphones ili kuepuka echo. Unaweza kuchapisha hata bila recording.</p></div>
    <div class="grid-2 w-full" style="gap:12px">
      <button id="saveDraftBtn" class="btn-secondary w-full py-4 text-lg">Hifadhi local</button>
      <button id="publishBtn" class="btn-gold w-full py-4 text-lg">${user ? '🚀 Chapisha Wimbo' : '🚀 Ingia kisha Chapisha'}</button>
    </div>
  </div>`;
}

function attachEvents() {
  if (step === 'genre') {
    document.querySelectorAll('.genre-option').forEach(btn => btn.addEventListener('click', () => { genre = btn.dataset.genre; render(); }));
    document.querySelectorAll('.lang-btn').forEach(btn => btn.addEventListener('click', () => { language = btn.dataset.lang; render(); }));
    document.getElementById('nextToKeywords')?.addEventListener('click', () => { step='keywords'; render(); });
  }
  if (step === 'keywords') {
    document.querySelectorAll('.kw-chip').forEach(btn => btn.addEventListener('click', () => {
      const kw = btn.dataset.kw; if (keywords.includes(kw)) keywords = keywords.filter(k=>k!==kw); else if (keywords.length<3) keywords=[...keywords,kw]; render();
    }));
    document.getElementById('backToGenre')?.addEventListener('click', ()=>{ step='genre'; render(); });
    document.getElementById('generateBtn')?.addEventListener('click', handleGenerate);
  }
  if (step === 'generating') {
    const wf = document.getElementById('gen-waveform');
    if (wf) for (let i=0;i<20;i++){ const bar=document.createElement('div'); bar.className='waveform-bar'; bar.style.height=(16+Math.random()*32)+'px'; bar.style.animationDelay=(i*0.07)+'s'; bar.style.animationDuration=(0.8+Math.random()*0.6)+'s'; wf.appendChild(bar); }
    let msgIdx=0; const msgEl=document.getElementById('loadingMsg'); if(messageInterval) clearInterval(messageInterval); messageInterval=setInterval(()=>{ msgIdx=(msgIdx+1)%LOADING_MESSAGES.length; if(msgEl) msgEl.textContent=LOADING_MESSAGES[msgIdx]; }, 2500);
  }
  if (step === 'studio') {
    document.getElementById('startRecordBtn')?.addEventListener('click', startRecording);
    document.getElementById('publishBtn')?.addEventListener('click', handlePublish);
    document.getElementById('saveDraftBtn')?.addEventListener('click', ()=>{ saveSession(); toast('Imehifadhiwa kwenye kifaa hiki'); });
    document.getElementById('enhanceHookBtn')?.addEventListener('click', enhanceHook);
  }
}

async function handleGenerate() {
  step = 'generating'; render();
  try {
    const [lyricsRes, beatRes] = await Promise.all([
      apiPost('/generate-lyrics', { genre, keywords, language }),
      apiPost('/generate-music', { genre }),
    ]);
    lyrics = lyricsRes; beat = beatRes; mixedBlob=null; mixedUrl=null; vocalBlob=null;
    if (messageInterval) clearInterval(messageInterval);
    step = 'studio'; render(); toast('Studio iko tayari!');
  } catch (err) {
    console.error(err); toast(err.message || 'Hitilafu imetokea. Jaribu tena.', 'error');
    if (messageInterval) clearInterval(messageInterval);
    step = 'keywords'; render();
  }
}

async function startRecording() {
  const ok = await recorder.requestPermission();
  if (!ok) { toast('Ruhusu microphone kwanza', 'error'); return; }
  recorder.start();
  recordState = 'recording'; recordSecs = 0; renderStudioRecording();
  recordTimer = setInterval(() => { recordSecs++; const t=document.getElementById('recordTimer'); if(t) t.textContent = `${String(Math.floor(recordSecs/60)).padStart(2,'0')}:${String(recordSecs%60).padStart(2,'0')}`; }, 1000);
}
async function stopRecording() {
  if (recordTimer) clearInterval(recordTimer);
  vocalBlob = await recorder.stop(); recorder.destroy();
  recordState = 'mixing';
  document.getElementById('recorderControls').innerHTML = `<div class="flex items-center gap-3 text-mchanga/60"><div class="spinner spinner-sm"></div><span class="font-mono">Tunachanganya sauti...</span></div>`;
  try {
    mixedBlob = await mixVocalAndBeat(vocalBlob, beat.audio_url);
    mixedUrl = URL.createObjectURL(mixedBlob);
    recordState = 'done';
    document.getElementById('recorderControls').innerHTML = `<button id="startRecordBtn" class="btn-secondary w-full py-3">Rekodi tena</button>`;
    document.getElementById('startRecordBtn')?.addEventListener('click', ()=>{ recordState='idle'; renderStudioRecording(); startRecording(); });
    document.getElementById('mixResult').innerHTML = `<div class="flex flex-col gap-3 w-full"><p class="eyebrow">Final mix preview</p><audio controls src="${mixedUrl}" class="w-full rounded-lg"></audio><a href="${mixedUrl}" download="${(lyrics.suggested_title||'unity-beatz-song').replace(/\s+/g,'_')}.wav" class="btn-ghost w-full text-center py-3 no-underline">Pakua WAV</a></div>`;
    toast('Mix iko tayari!');
  } catch (e) { console.error(e); toast('Imeshindikana kuchanganya sauti. Jaribu tena.', 'error'); recordState='idle'; renderStudioRecording(); }
}
function renderStudioRecording() {
  const c = document.getElementById('recorderControls'); if(!c) return;
  if (recordState === 'idle') {
    c.innerHTML = '<button id="startRecordBtn" class="btn-primary w-full py-4 text-lg">🎙️ Anza Kurekodi</button>';
    document.getElementById('startRecordBtn')?.addEventListener('click', startRecording);
  } else if (recordState === 'recording') {
    c.innerHTML = `<div class="flex flex-col items-center gap-4 w-full"><div class="flex items-center gap-2"><div style="width:12px;height:12px;border-radius:50%;background:#ef4444" class="animate-pulse"></div><span class="font-mono text-mchanga" id="recordTimer">00:00</span></div><button id="stopRecordBtn" class="btn-ghost w-full py-4 text-lg" style="border-color:rgba(239,68,68,.5);color:#f87171">■ Simamisha</button></div>`;
    document.getElementById('stopRecordBtn')?.addEventListener('click', stopRecording);
  }
}

async function enhanceHook(){
  const btn = document.getElementById('enhanceHookBtn');
  const chorus = document.getElementById('editChorus')?.value || lyrics?.chorus || '';
  btn.disabled = true; btn.textContent = 'AI...';
  try {
    const res = await apiPost('/ai/enhance-hook', { text: chorus, genre, language });
    if (res.hook) document.getElementById('editChorus').value = res.hook;
    if (res.title && document.getElementById('songTitle')) document.getElementById('songTitle').value = res.title;
    toast('Hook imeboreshwa');
  } catch (e) { toast(e.message, 'error'); }
  finally { btn.disabled = false; btn.textContent = 'AI Enhance Hook'; }
}

async function handlePublish() {
  const user = await requireAuth();
  if (!user) { saveSession(); toast('Ingia kwanza ili kuchapisha wimbo wako', 'error'); setTimeout(()=>location.href='/login.html', 800); return; }
  const btn = document.getElementById('publishBtn');
  btn.disabled = true; btn.textContent = 'Inachapisha...';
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
      genre, language, keywords,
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
      try { await apiPost(`/challenges/${encodeURIComponent(challengeId)}/submit`, { song_id: created.id }, true); toast('Wimbo umetumwa kwenye challenge!'); } catch(e) { console.warn(e); }
    }
    toast('Wimbo umechapishwa! 🎉');
    clearSession();
    setTimeout(()=>{ window.location.href = `/song.html?id=${encodeURIComponent(created.id)}`; }, 700);
  } catch (err) {
    console.error(err); toast(err.message || 'Hitilafu imetokea. Jaribu tena.', 'error');
    btn.disabled = false; btn.textContent = '🚀 Chapisha Wimbo';
  }
}

initNav();
render();
