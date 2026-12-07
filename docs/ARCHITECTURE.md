# Muungano Beats Lab – Architecture Overview

## Zero-Cost Stack

| Layer          | Technology                        | Free Limit               |
|----------------|-----------------------------------|--------------------------|
| Frontend/Host  | Next.js 14 PWA on Vercel          | 100GB bandwidth/mo       |
| Database       | Supabase PostgreSQL               | 500MB, 50k MAU           |
| Auth           | Supabase Auth                     | Free                     |
| File Storage   | Supabase Storage + Cloudinary     | 1GB + 25GB               |
| AI Lyrics      | Google Gemini 1.5 Flash           | 1,500 req/day free       |
| AI Music       | Meta MusicGen on HF Spaces        | Free CPU/GPU             |
| Audio Record   | Web Audio API + MediaRecorder     | Browser-native, $0       |
| Audio Mix      | OfflineAudioContext (client-side) | Browser-native, $0       |
| Styling        | Tailwind CSS                      | Open-source              |
| CI/CD          | GitHub Actions + Vercel           | 2,000 min/mo + auto      |

## Data Flow

1. User selects genre + keywords on mobile PWA
2. `POST /api/generate-lyrics` → Gemini 1.5 Flash returns chorus/verse/fact JSON
3. `POST /api/generate-music` → HF MusicGen Space returns .wav URL (parallel)
4. Browser renders editable lyrics + audio player
5. User records vocals via MediaRecorder (no server cost)
6. OfflineAudioContext mixes vocal + beat → .wav (on device)
7. Final audio + metadata saved to Supabase
8. Leaderboard populated by votes (Supabase RLS enforced)

## Key Design Decisions

- **Client-side mixing**: No server compute costs for audio processing
- **Cold-start UX**: Animated loading screen with Swahili proverbs masks HF warmup
- **Cron pinger**: cron-job.org keeps HF Space warm (free)
- **Pre-generated fallback beats**: 20–30 beats pre-stored in Supabase as instant fallbacks
- **ISR on leaderboard**: revalidate every 60s – no real-time cost
- **RLS everywhere**: Supabase Row Level Security protects all data
