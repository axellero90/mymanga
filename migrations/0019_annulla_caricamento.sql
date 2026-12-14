-- MyManga — copia delle edizioni prima di «Carica da AnimeClick», per poterlo annullare
CREATE TABLE IF NOT EXISTS import_undo (
  opera TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  at TEXT NOT NULL DEFAULT (datetime('now'))
);
