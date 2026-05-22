CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  username VARCHAR(20) NOT NULL UNIQUE,
  profile_id VARCHAR(20) NOT NULL UNIQUE,
  display_name VARCHAR(24) NOT NULL,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT '在线',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS media_files (
  id UUID PRIMARY KEY,
  owner_id UUID REFERENCES users(id) ON DELETE SET NULL,
  filename VARCHAR(160) NOT NULL,
  content_type VARCHAR(80) NOT NULL,
  byte_size INTEGER NOT NULL CHECK (byte_size > 0),
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS avatar_media_id UUID REFERENCES media_files(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS friendships (
  id UUID PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  friend_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note VARCHAR(32) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (owner_id, friend_id),
  CHECK (owner_id <> friend_id)
);

CREATE TABLE IF NOT EXISTS friend_requests (
  id UUID PRIMARY KEY,
  requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note VARCHAR(32) NOT NULL DEFAULT '',
  status VARCHAR(16) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (requester_id, recipient_id),
  CHECK (requester_id <> recipient_id),
  CHECK (status IN ('pending', 'accepted', 'declined'))
);

CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY,
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL DEFAULT '',
  attachment_media_id UUID REFERENCES media_files(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at TIMESTAMPTZ,
  CHECK (char_length(body) <= 2000),
  CHECK (char_length(body) > 0 OR attachment_media_id IS NOT NULL)
);

ALTER TABLE messages
  ADD COLUMN IF NOT EXISTS attachment_media_id UUID REFERENCES media_files(id) ON DELETE SET NULL;

ALTER TABLE messages
  ALTER COLUMN body SET DEFAULT '';

ALTER TABLE messages
  DROP CONSTRAINT IF EXISTS messages_body_check;

ALTER TABLE messages
  DROP CONSTRAINT IF EXISTS messages_body_or_attachment_check;

ALTER TABLE messages
  ADD CONSTRAINT messages_body_or_attachment_check
  CHECK (char_length(body) <= 2000 AND (char_length(body) > 0 OR attachment_media_id IS NOT NULL));

CREATE INDEX IF NOT EXISTS idx_friendships_owner ON friendships(owner_id);
CREATE INDEX IF NOT EXISTS idx_friend_requests_recipient_status ON friend_requests(recipient_id, status, created_at);
CREATE INDEX IF NOT EXISTS idx_friend_requests_requester_status ON friend_requests(requester_id, status, created_at);
CREATE INDEX IF NOT EXISTS idx_messages_pair_time
  ON messages(sender_id, receiver_id, created_at);
