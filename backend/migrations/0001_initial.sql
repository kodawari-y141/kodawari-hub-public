-- 002-backend-api 初期マイグレーション。
-- データモデルの根拠: specs/002-backend-api/data-model.md
-- 詳細な制約説明は同ドキュメントを参照。

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY NOT NULL,
  nickname      TEXT NOT NULL,
  session_token TEXT NOT NULL UNIQUE,
  created_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS users_session_token_idx ON users(session_token);

CREATE TABLE IF NOT EXISTS kodawari (
  id          TEXT PRIMARY KEY NOT NULL,
  user_id     TEXT NOT NULL UNIQUE,
  front_text  TEXT NOT NULL,
  back_text   TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS kodawari_user_id_idx ON kodawari(user_id);
