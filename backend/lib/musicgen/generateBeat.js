const GENRE_PROMPTS = {
  amapiano: 'Amapiano instrumental beat. Log drum bass, airy pads, shaker percussion, soulful piano chords, {bpm} BPM, South African amapiano groove with Tanzanian flavor, no vocals.',
  bongo_flava: 'Upbeat Bongo Flava instrumental beat. Driving African drums, melodic piano riff, modern trap hi-hats, {bpm} BPM, major key, clean production, no vocals.',
  singeli: 'High-energy Singeli beat. Very fast tempo {bpm} BPM, frantic electronic drums, repetitive synth melody, gritty Tanzanian bassline, raw and danceable, no vocals.',
  taarab: 'Traditional Taarab instrumental. Oud melody, tabla drums, accordion, slow romantic tempo {bpm} BPM, Middle Eastern minor scale, Zanzibar coastal feel, no vocals.',
  afrobeat: 'Afrobeat instrumental. Syncopated rhythm guitar, brass stabs, talking drum, {bpm} BPM, polyrhythmic percussion, West African groove meets East Africa, no vocals.',
  hip_hop_swa: 'Swahili Hip-Hop instrumental beat. Boom-bap drums with 808 bass, melodic sample, {bpm} BPM, East African street sound, minor key, no vocals.',
};

const GENRE_BPM = {
  bongo_flava: 95,
  singeli: 180,
  taarab: 75,
  afrobeat: 105,
  hip_hop_swa: 88,
  amapiano: 112,
};

function buildMusicPrompt(req) {
  const bpm = req.bpm ?? GENRE_BPM[req.genre];
  const template = GENRE_PROMPTS[req.genre] ?? GENRE_PROMPTS.bongo_flava;
  const base = template.replace('{bpm}', String(bpm));
  const duration = `${req.duration ?? 30} seconds long.`;
  const mood = req.mood ? `Mood: ${req.mood}.` : '';
  return `${base} ${mood} ${duration}`.trim();
}

export async function generateBeat(req) {
  const HF_SPACE_URL = process.env.HF_MUSICGEN_SPACE_URL;
  const HF_TOKEN = process.env.HF_API_TOKEN;

  if (!HF_SPACE_URL) {
    throw new Error('HF_MUSICGEN_SPACE_URL not configured');
  }

  const prompt = buildMusicPrompt(req);

  const payload = {
    data: [
      prompt,
      req.duration ?? 30,
    ],
  };

  const headers = { 'Content-Type': 'application/json' };
  if (HF_TOKEN) headers['Authorization'] = `Bearer ${HF_TOKEN}`;

  const response = await fetch(`${HF_SPACE_URL}/api/predict`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(180_000),
  });

  if (!response.ok) {
    throw new Error(`MusicGen API error: ${response.status} ${response.statusText}`);
  }

  const result = await response.json();
  const audioData = result?.data?.[0];
  if (!audioData) throw new Error('No audio returned from MusicGen');

  const audioUrl = audioData.startsWith('http')
    ? audioData
    : `${HF_SPACE_URL}/file=${audioData}`;

  return {
    audio_url: audioUrl,
    duration_seconds: req.duration ?? 30,
    prompt_used: prompt,
  };
}

