-- MyManga — indirizzo della copertina ufficiale in alta definizione (vuoto = cercata e non trovata)
CREATE TABLE covers_hd (
  id TEXT PRIMARY KEY,
  k TEXT NOT NULL,
  url TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- One Piece Campus 7 (uscito il 10/11/2026): codice ISBN, se il volume c'è ed è senza codice
UPDATE edizioni SET data = json_set(data, '$.items[' || (SELECT key FROM json_each(edizioni.data, '$.items') WHERE lower(trim(json_extract(value, '$.t'))) = 'one piece campus 7' OR (lower(trim(json_extract(value, '$.t'))) = 'one piece campus' AND json_extract(value, '$.nv') = 7) LIMIT 1) || '].isbn', '9788822669018')
WHERE opera = 'one-piece' AND EXISTS (SELECT 1 FROM json_each(edizioni.data, '$.items') WHERE (lower(trim(json_extract(value, '$.t'))) = 'one piece campus 7' OR (lower(trim(json_extract(value, '$.t'))) = 'one piece campus' AND json_extract(value, '$.nv') = 7)) AND COALESCE(json_extract(value, '$.isbn'), '') = '');
