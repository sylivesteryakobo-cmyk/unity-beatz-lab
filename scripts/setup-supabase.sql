-- ============================================================
-- Unity Beats Lab – Supabase Database Schema
-- Run this in the Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ---- Users (extends Supabase auth.users) ----
CREATE TABLE IF NOT EXISTS public.users (
  id                    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username              TEXT UNIQUE NOT NULL,
  avatar_url            TEXT,
  bio                   TEXT,
  region                TEXT,  -- Tanzania region e.g. Dar es Salaam, Zanzibar
  total_votes_received  INTEGER NOT NULL DEFAULT 0,
  songs_created         INTEGER NOT NULL DEFAULT 0,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---- Songs ----
CREATE TABLE IF NOT EXISTS public.songs (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title             TEXT NOT NULL,
  genre             TEXT NOT NULL CHECK (genre IN ('bongo_flava','singeli','taarab','afrobeat','hip_hop_swa')),
  language          TEXT NOT NULL CHECK (language IN ('sw','en','sw_en')),
  keywords          TEXT[] NOT NULL DEFAULT '{}',
  lyrics_chorus     TEXT NOT NULL,
  lyrics_verse      TEXT NOT NULL,
  historical_fact   TEXT NOT NULL DEFAULT '',
  backing_track_url TEXT NOT NULL,
  vocal_url         TEXT,
  final_mix_url     TEXT,
  cover_art_url     TEXT,
  bpm               INTEGER,
  duration_seconds  INTEGER NOT NULL DEFAULT 30,
  votes_count       INTEGER NOT NULL DEFAULT 0,
  plays_count       INTEGER NOT NULL DEFAULT 0,
  is_published      BOOLEAN NOT NULL DEFAULT FALSE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---- Votes (one per user per song) ----
CREATE TABLE IF NOT EXISTS public.votes (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  song_id    UUID NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(song_id, user_id)
);

-- ---- Plays ----
CREATE TABLE IF NOT EXISTS public.plays (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  song_id    UUID NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  user_id    UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---- Indexes ----
CREATE INDEX IF NOT EXISTS idx_songs_votes     ON public.songs(votes_count DESC);
CREATE INDEX IF NOT EXISTS idx_songs_genre     ON public.songs(genre);
CREATE INDEX IF NOT EXISTS idx_songs_published ON public.songs(is_published);
CREATE INDEX IF NOT EXISTS idx_votes_song      ON public.votes(song_id);

-- ---- RPC: Increment votes ----
CREATE OR REPLACE FUNCTION increment_votes(song_id UUID)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.songs  SET votes_count = votes_count + 1 WHERE id = song_id;
  UPDATE public.users  SET total_votes_received = total_votes_received + 1
    WHERE id = (SELECT user_id FROM public.songs WHERE id = song_id);
END;
$$;

-- ---- RPC: Increment plays ----
CREATE OR REPLACE FUNCTION increment_plays(song_id UUID)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.songs SET plays_count = plays_count + 1 WHERE id = song_id;
END;
$$;

-- ---- Row Level Security ----
ALTER TABLE public.users  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.songs  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plays  ENABLE ROW LEVEL SECURITY;

-- Users: anyone can read; only owner can update
CREATE POLICY "users_select"  ON public.users FOR SELECT USING (true);
CREATE POLICY "users_insert"  ON public.users FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "users_update"  ON public.users FOR UPDATE USING (auth.uid() = id);

-- Songs: anyone can read published; owner can manage all
CREATE POLICY "songs_select_public" ON public.songs FOR SELECT USING (is_published = true OR auth.uid() = user_id);
CREATE POLICY "songs_insert"        ON public.songs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "songs_update"        ON public.songs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "songs_delete"        ON public.songs FOR DELETE USING (auth.uid() = user_id);

-- Votes: authenticated users only
CREATE POLICY "votes_select" ON public.votes FOR SELECT USING (true);
CREATE POLICY "votes_insert" ON public.votes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "votes_delete" ON public.votes FOR DELETE USING (auth.uid() = user_id);

-- Plays: insert only
CREATE POLICY "plays_insert" ON public.plays FOR INSERT WITH CHECK (true);
CREATE POLICY "plays_select" ON public.plays FOR SELECT USING (auth.uid() = user_id);

-- ============================================================
-- Supabase Storage Buckets (run separately in Storage UI or via API)
-- ============================================================
-- CREATE BUCKET backing-tracks (public)
-- CREATE BUCKET vocals         (private)
-- CREATE BUCKET final-mixes    (public)
-- CREATE BUCKET avatars        (public)
