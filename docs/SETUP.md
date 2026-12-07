# Muungano Beats Lab – Setup Guide

## Prerequisites
- Node.js 18+
- A free [Supabase](https://supabase.com) account
- A free [Google AI Studio](https://aistudio.google.com) account (Gemini API key)
- A free [Hugging Face](https://huggingface.co) account
- A free [Vercel](https://vercel.com) account (deployment)
- A free [Cloudinary](https://cloudinary.com) account (audio storage)

---

## 1. Clone & Install
```bash
git clone https://github.com/YOUR_USERNAME/muungano-beats-lab
cd muungano-beats-lab
npm install
cp .env.local.example .env.local
```

---

## 2. Supabase Setup
1. Create a new Supabase project at supabase.com
2. Go to **SQL Editor** → paste and run `scripts/setup-supabase.sql`
3. Go to **Storage** → create 4 buckets:
   - `backing-tracks` (public)
   - `vocals` (private)
   - `final-mixes` (public)
   - `avatars` (public)
4. Copy your **Project URL** and **anon key** into `.env.local`

---

## 3. Google Gemini API Key
1. Go to [aistudio.google.com](https://aistudio.google.com)
2. Click **Get API Key** → Create API key
3. Paste into `.env.local` as `GEMINI_API_KEY`
4. Free limit: **1,500 requests/day** – more than enough for launch

---

## 4. Hugging Face MusicGen Space
1. Create account at [huggingface.co](https://huggingface.co)
2. Go to **Spaces** → **Create new Space**
3. Name it `musicgen-api`, select **Gradio** SDK
4. In the Space repo, create `app.py`:
```python
import gradio as gr
from audiocraft.models import MusicGen
import numpy as np
import scipy.io.wavfile as wav
import tempfile
import os

model = MusicGen.get_pretrained('facebook/musicgen-small')

def generate(prompt: str, duration: int = 30):
    model.set_generation_params(duration=duration)
    wav_output = model.generate([prompt])
    audio = wav_output[0].cpu().numpy()
    
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f:
        wav.write(f.name, 32000, audio.squeeze().T)
        return f.name

demo = gr.Interface(fn=generate, inputs=["text", gr.Slider(15, 30, 30)], outputs="audio")
demo.launch()
```
5. Add `requirements.txt`: `audiocraft`
6. Wait for Space to build (5–10 min)
7. Copy your Space URL into `.env.local` as `HF_MUSICGEN_SPACE_URL`

### Keep Space warm (free)
Sign up at [cron-job.org](https://cron-job.org) and create a job to ping:
`https://YOUR-USERNAME-musicgen-api.hf.space` every **15 minutes**

---

## 5. Cloudinary Setup
1. Create free account at [cloudinary.com](https://cloudinary.com)
2. Copy **Cloud Name**, **API Key**, **API Secret** to `.env.local`
3. Free tier: 25GB storage + 25GB bandwidth/month

---

## 6. Run Locally
```bash
npm run dev
# Open http://localhost:3000
```

---

## 7. Deploy to Vercel
```bash
npm install -g vercel
vercel
# Follow prompts, add all env vars from .env.local
```

Or connect your GitHub repo at [vercel.com](https://vercel.com) for automatic deploys.

---

## Architecture Summary

```
User Browser (PWA)
  ↓ genre + keywords
Vercel: Next.js API Route
  ↓ parallel requests
Gemini 1.5 Flash (lyrics)    +    HF MusicGen Space (beat)
  ↓ lyrics JSON                        ↓ .wav audio URL
Browser: lyrics editor + beat player
  ↓ user records vocals (MediaRecorder)
Browser: OfflineAudioContext mixes vocal + beat → .wav
  ↓ final mix
Supabase Storage + Supabase DB (metadata)
  ↓ published
Leaderboard (votes, plays)
```

**Total monthly cost at launch scale: $0.00**
