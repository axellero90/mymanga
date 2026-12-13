-- MyManga — copertine e totali da AnimeClick
-- Pagina "edizioni" di una serie, già letta e ridotta all'elenco dei volumi (si rilegge al massimo ogni 12 ore)
CREATE TABLE ac_cache (
  opera TEXT PRIMARY KEY,
  url TEXT NOT NULL,
  rows TEXT NOT NULL,
  fetched_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- collegamenti alle pagine AnimeClick delle serie di partenza (solo se non sono già impostati)
UPDATE opere SET data = json_set(data, '$.animeclick', 'https://www.animeclick.it/manga/9556/one-piece/edizioni') WHERE id = 'one-piece' AND json_extract(data, '$.animeclick') IS NULL;
UPDATE opere SET data = json_set(data, '$.animeclick', 'https://www.animeclick.it/manga/38190/dandadan/edizioni') WHERE id = 'dandadan' AND json_extract(data, '$.animeclick') IS NULL;
UPDATE opere SET data = json_set(data, '$.animeclick', 'https://www.animeclick.it/manga/27917/solo-leveling/edizioni') WHERE id = 'solo-leveling' AND json_extract(data, '$.animeclick') IS NULL;
