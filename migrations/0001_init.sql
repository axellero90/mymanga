-- MyManga — schema iniziale
-- Accesso: un solo utente (il proprietario della collezione).
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  user_agent TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_sessions_user ON sessions(user_id);

CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL DEFAULT (datetime('now')),
  user_email TEXT,
  action TEXT NOT NULL,
  details TEXT,
  ip TEXT
);
CREATE INDEX idx_audit_action ON audit_log(action, at);

-- Libreria: ogni riga è un documento JSON (stesso formato della prima versione dell'app).
-- serie
CREATE TABLE opere (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- edizioni di una serie (regolare, edicola, speciale, mondo)
CREATE TABLE edizioni (
  id TEXT PRIMARY KEY,
  opera TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_edizioni_opera ON edizioni(opera);

-- copie: un volume di un'edizione in una versione (Regolare, Variant…), posseduta o desiderata
CREATE TABLE copie (
  id TEXT PRIMARY KEY,
  ed TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_copie_ed ON copie(ed);

-- copertine: una per volume (id = <edizione>_<numero>), immagine in base64
CREATE TABLE covers (
  id TEXT PRIMARY KEY,
  ed TEXT NOT NULL,
  n INTEGER NOT NULL,
  mime TEXT NOT NULL,
  b64 TEXT NOT NULL,
  source TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_covers_ed ON covers(ed);

-- risposte delle banche dati dei libri, per non chiederle due volte
CREATE TABLE isbn_cache (
  isbn TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  fetched_at TEXT NOT NULL DEFAULT (datetime('now'))
);
