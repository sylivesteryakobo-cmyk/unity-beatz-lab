-- Unity Beatz Lab (MySQL) - import this file on your hosting/phpMyAdmin
-- If your host already provides a database, select it first, then import.
-- Optional local setup:
-- CREATE DATABASE IF NOT EXISTS unity_beats_lab CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- USE unity_beats_lab;

SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(36) PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  avatar_url VARCHAR(500) NULL,
  cover_url VARCHAR(500) NULL,
  bio TEXT NULL,
  region VARCHAR(100) NULL,
  role ENUM('artist','producer','both','admin') NOT NULL DEFAULT 'both',
  is_verified TINYINT(1) NOT NULL DEFAULT 0,
  total_votes_received INT NOT NULL DEFAULT 0,
  songs_created INT NOT NULL DEFAULT 0,
  beats_uploaded INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS songs (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  title VARCHAR(160) NOT NULL,
  genre VARCHAR(40) NOT NULL,
  language VARCHAR(10) NOT NULL DEFAULT 'sw_en',
  keywords JSON NULL,
  lyrics_chorus TEXT NOT NULL,
  lyrics_verse TEXT NOT NULL,
  historical_fact TEXT NULL,
  backing_track_url VARCHAR(500) NULL,
  vocal_url VARCHAR(500) NULL,
  final_mix_url VARCHAR(500) NULL,
  cover_art_url VARCHAR(500) NULL,
  bpm INT NULL,
  duration_seconds INT NOT NULL DEFAULT 30,
  votes_count INT NOT NULL DEFAULT 0,
  plays_count INT NOT NULL DEFAULT 0,
  comments_count INT NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_songs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_songs_published_created (is_published, created_at),
  INDEX idx_songs_genre (genre),
  INDEX idx_songs_votes (votes_count)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS beats (
  id VARCHAR(36) PRIMARY KEY,
  producer_id VARCHAR(36) NOT NULL,
  title VARCHAR(160) NOT NULL,
  description TEXT NULL,
  genre VARCHAR(40) NOT NULL,
  mood VARCHAR(60) NULL,
  bpm INT NULL,
  musical_key VARCHAR(20) NULL,
  price_tzs INT NOT NULL DEFAULT 0,
  license_type ENUM('free','mp3_lease','wav_lease','exclusive') NOT NULL DEFAULT 'free',
  tags JSON NULL,
  audio_preview_url VARCHAR(500) NOT NULL,
  audio_master_url VARCHAR(500) NULL,
  cover_art_url VARCHAR(500) NULL,
  plays_count INT NOT NULL DEFAULT 0,
  likes_count INT NOT NULL DEFAULT 0,
  downloads_count INT NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_beats_user FOREIGN KEY (producer_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_beats_genre (genre),
  INDEX idx_beats_created (created_at),
  INDEX idx_beats_price (price_tzs)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS votes (
  id VARCHAR(36) PRIMARY KEY,
  song_id VARCHAR(36) NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_vote (song_id, user_id),
  CONSTRAINT fk_votes_song FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE,
  CONSTRAINT fk_votes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS beat_likes (
  id VARCHAR(36) PRIMARY KEY,
  beat_id VARCHAR(36) NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_beat_like (beat_id, user_id),
  CONSTRAINT fk_beat_likes_beat FOREIGN KEY (beat_id) REFERENCES beats(id) ON DELETE CASCADE,
  CONSTRAINT fk_beat_likes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS comments (
  id VARCHAR(36) PRIMARY KEY,
  song_id VARCHAR(36) NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_comments_song FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE,
  CONSTRAINT fk_comments_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_comments_song_created (song_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bookmarks (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  song_id VARCHAR(36) NULL,
  beat_id VARCHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_bookmark_song (user_id, song_id),
  UNIQUE KEY uniq_bookmark_beat (user_id, beat_id),
  CONSTRAINT fk_bookmarks_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_bookmarks_song FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE,
  CONSTRAINT fk_bookmarks_beat FOREIGN KEY (beat_id) REFERENCES beats(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS plays (
  id VARCHAR(36) PRIMARY KEY,
  song_id VARCHAR(36) NULL,
  beat_id VARCHAR(36) NULL,
  user_id VARCHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_plays_song FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE,
  CONSTRAINT fk_plays_beat FOREIGN KEY (beat_id) REFERENCES beats(id) ON DELETE CASCADE,
  CONSTRAINT fk_plays_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_plays_song (song_id),
  INDEX idx_plays_beat (beat_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS challenges (
  id VARCHAR(36) PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  theme VARCHAR(120) NULL,
  genre VARCHAR(40) NULL,
  prize VARCHAR(160) NULL,
  cover_art_url VARCHAR(500) NULL,
  starts_at DATETIME NOT NULL,
  ends_at DATETIME NOT NULL,
  created_by VARCHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_challenges_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS challenge_submissions (
  id VARCHAR(36) PRIMARY KEY,
  challenge_id VARCHAR(36) NOT NULL,
  song_id VARCHAR(36) NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_challenge_song (challenge_id, song_id),
  CONSTRAINT fk_sub_challenge FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE,
  CONSTRAINT fk_sub_song FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE,
  CONSTRAINT fk_sub_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  type VARCHAR(40) NOT NULL,
  message VARCHAR(255) NOT NULL,
  link VARCHAR(255) NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notifications_user_read (user_id, is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO challenges (id, title, description, theme, genre, prize, starts_at, ends_at)
SELECT UUID(), 'Muungano wa Sauti 2026', 'Tunga wimbo unaosherehekea umoja wa Tanzania kwa mtindo wako.', 'Umoja na Maendeleo', 'bongo_flava', 'Featured kwenye Homepage + Producer Badge', NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY)
WHERE NOT EXISTS (SELECT 1 FROM challenges WHERE title='Muungano wa Sauti 2026');

INSERT INTO challenges (id, title, description, theme, genre, prize, starts_at, ends_at)
SELECT UUID(), 'Singeli Street Challenge', 'Weka nguvu ya mitaani kwenye beat ya singeli na ujumbe wa umoja.', 'Nguvu ya Vijana', 'singeli', 'Top 10 Leaderboard Spotlight', NOW(), DATE_ADD(NOW(), INTERVAL 21 DAY)
WHERE NOT EXISTS (SELECT 1 FROM challenges WHERE title='Singeli Street Challenge');
