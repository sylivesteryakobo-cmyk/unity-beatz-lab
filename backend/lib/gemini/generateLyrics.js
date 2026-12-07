const GENRE_LABELS = {
  bongo_flava: 'Bongo Flava',
  singeli: 'Singeli',
  taarab: 'Taarab',
  afrobeat: 'Afrobeat',
  hip_hop_swa: 'Hip-Hop Swahili',
  amapiano: 'Amapiano',
};

const GENRE_BPM = {
  bongo_flava: 95,
  singeli: 180,
  taarab: 75,
  afrobeat: 105,
  hip_hop_swa: 88,
  amapiano: 112,
};

const FALLBACK_FACTS = [
  'Tanzania iliundwa mnamo Aprili 26, 1964, baada ya muungano wa Tanganyika na Zanzibar.',
  'Mwalimu Julius Nyerere alikuwa Rais wa kwanza wa Tanzania na mtetezi mkubwa wa Umoja wa Afrika.',
  'Kiswahili ni lugha ya taifa ya Tanzania inayounganisha makabila zaidi ya 120.',
  'Kilimanjaro, mlima mrefu zaidi Afrika, uko Tanzania na ni alama ya utukufu wa taifa.',
  'Zanzibar ilijulikana kama "kisiwa cha viungo" na ilikuwa kituo cha biashara kwa karne nyingi.',
];

const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

function buildSystemPrompt(req) {
  const genreLabel = GENRE_LABELS[req.genre];
  const keywordStr = req.keywords.join(', ');
  const langInstruction =
    req.language === 'sw' ? 'Write entirely in Kiswahili.' :
    req.language === 'en' ? 'Write entirely in English.' :
    'Write in a natural mix of Kiswahili and English (code-switching), as commonly done in Tanzanian music.';

  return `You are a professional Kiswahili songwriter and Tanzanian historian specializing in Tanzanian music culture and the spirit of Muungano wa Tanganyika na Zanzibar.

Generate a song skeleton in the  genre for Tanzanian listeners. If keywords include Muungano/Umoja/Tanzania themes, celebrate them naturally.
Keywords to incorporate naturally: ${keywordStr}.
${langInstruction}
Tone: ${req.tone ?? 'youthful, proud, unifying, and hopeful'}.
Structure:
  - Chorus: exactly 4 lines
  - Verse: exactly 8 lines
  - A short, accurate historical fact about the Muungano (1â€“2 sentences)
  - A suggested song title (max 5 words)

The lyrics must reference real benefits of the Union (freedom of movement, shared education, economic strength, cultural unity).

Respond ONLY in valid JSON. No markdown, no extra text. Format:
{
  "chorus": "line1\\nline2\\nline3\\nline4",
  "verse": "line1\\nline2\\nline3\\nline4\\nline5\\nline6\\nline7\\nline8",
  "historical_fact": "...",
  "suggested_title": "..."
}`;
}

export async function generateLyrics(req) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY not set');

  const response = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: buildSystemPrompt(req) }] }],
      generationConfig: {
        temperature: 0.85,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 800,
      },
      safetySettings: [
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
      ],
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(`Gemini API error ${response.status}: ${JSON.stringify(err)}`);
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

  const clean = rawText.replace(/```json|```/g, '').trim();

  try {
    return JSON.parse(clean);
  } catch {
    return {
      chorus: `Umoja wetu ni nguvu yetu\nTanzania moja, moyo mmoja\nPamoja tunainuka juu\nUmoja wetu hauvunjiki`,
      verse: `${req.keywords[0] ?? 'Amani'} inatawala ardhi hii\nVijana tunaimba pamoja leo\nToka Kilimanjaro hadi baharini\nNchi yetu ina neema nyingi\nWalimu walitufundisha ukweli\nHistoria yetu ni tunu ya dhahabu\nMuungano ulizaa furaha yetu\nTunashukuru waanzilishi wetu`,
      historical_fact: FALLBACK_FACTS[Math.floor(Math.random() * FALLBACK_FACTS.length)],
      suggested_title: `Wimbo wa ${req.keywords[0] ?? 'Umoja'}`,
    };
  }
}

