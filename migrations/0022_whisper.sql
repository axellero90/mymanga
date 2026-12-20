-- MyManga — Whisper di Virand (Andrea Virnicchi), Mangasenpai / Sensei: non c'è su AnimeClick.
-- Serie in 5 volumi; vol. 1 (Lucca 2026, in fumetteria a novembre 2026) e vol. 2 (fumetterie: febbraio 2027) con le loro variant.
-- Solo in una libreria già avviata (su un database vuoto deve partire il catalogo iniziale).
-- Copertine: campo "img" degli elementi e "imgs" dell'edizione, usati da «Cerca le copertine che mancano».
INSERT INTO opere (id, data)
SELECT 'whisper', json_object('nome', 'Whisper', 'autore', 'Virand (Andrea Virnicchi)', 'jp', 5, 'jpStato', 'In corso', 'note', 'Manga italiano nato su MANGA Plus Creators. Edizione italiana Mangasenpai (marchio Sensei), prevista in 5 volumi. Non è su AnimeClick.', 'animeclick', '', 'ordine', (SELECT COUNT(*) + 1 FROM opere))
WHERE EXISTS (SELECT 1 FROM opere) AND NOT EXISTS (SELECT 1 FROM opere WHERE lower(trim(json_extract(data, '$.nome'))) = 'whisper');
INSERT INTO edizioni (id, opera, data)
SELECT 'whisper-ms', (SELECT id FROM opere WHERE lower(trim(json_extract(data, '$.nome'))) = 'whisper' ORDER BY id = 'whisper' DESC LIMIT 1), json_object('opera', (SELECT id FROM opere WHERE lower(trim(json_extract(data, '$.nome'))) = 'whisper' ORDER BY id = 'whisper' DESC LIMIT 1), 'nome', 'Edizione regolare', 'tipo', 'regolare', 'editore', 'Mangasenpai (Sensei)', 'lingua', 'Italiano', 'usciti', 2, 'previsti', 5, 'stato', 'In corso', 'colore', '#1f3b5c', 'note', 'Vol. 1: 8,90 €, 240 pagine, 12,8 x 18,2, ISBN 9791282111911 (Lucca 2026, in fumetteria a novembre 2026). Vol. 2: 8,90 € (Mangasenpai store; in fumetteria dal 28/02/2027).', 'verifica', json('true'), 'ac', '', 'ordine', 1, 'items', json('[]'), 'isbns', json_object('1', '9791282111911'), 'listini', json_object('1', 8.9, '2', 8.9), 'imgs', json_object('1', 'https://comicscorner.it/wp-content/uploads/2026/08/whisper.jpg'))
WHERE EXISTS (SELECT 1 FROM opere WHERE lower(trim(json_extract(data, '$.nome'))) = 'whisper') AND NOT EXISTS (SELECT 1 FROM edizioni WHERE id = 'whisper-ms');
INSERT INTO edizioni (id, opera, data)
SELECT 'whisper-variant', (SELECT id FROM opere WHERE lower(trim(json_extract(data, '$.nome'))) = 'whisper' ORDER BY id = 'whisper' DESC LIMIT 1), json_object('opera', (SELECT id FROM opere WHERE lower(trim(json_extract(data, '$.nome'))) = 'whisper' ORDER BY id = 'whisper' DESC LIMIT 1), 'nome', 'Variant e limited', 'tipo', 'variant', 'editore', 'Mangasenpai (Sensei)', 'lingua', 'Italiano', 'usciti', 0, 'previsti', null, 'stato', '', 'colore', '#8a8a8a', 'note', 'Variant vol. 1: cover di Hagane (Max Dall''Oglio - Krakenmare), 9,90 €, ISBN 9791282111935; Variant Lucca 2026, 9,90 €; Variant Christmas di Virand, 100 copie (click day 11/12), 9,90 €. Variant vol. 2: 9,90 € con carta JERA (in fumetteria dal 28/02/2027).', 'verifica', json('true'), 'ac', '', 'ordine', 2,
  'items', json_array(
    json_object('n', 1, 't', 'Variant Edition (cover di Hagane)', 'vol', 1, 'ed', 'Mangasenpai (Sensei)', 'isbn', '9791282111935', 'img', 'https://comicscorner.it/wp-content/uploads/2026/11/whisper-1-di-5-variant-1.png'),
    json_object('n', 2, 't', 'Variant Lucca 2026', 'vol', 1, 'ed', 'Mangasenpai (Sensei)', 'isbn', '', 'img', 'https://comicscorner.it/wp-content/uploads/2026/11/whisper-1-di-5-variant-lucca-2026.png'),
    json_object('n', 3, 't', 'Variant Christmas (100 copie)', 'vol', 1, 'ed', 'Mangasenpai (Sensei)', 'isbn', ''),
    json_object('n', 4, 't', 'Variant Edition', 'vol', 2, 'ed', 'Mangasenpai (Sensei)', 'isbn', '')),
  'listini', json_object('1', 9.9, '2', 9.9, '3', 9.9, '4', 9.9))
WHERE EXISTS (SELECT 1 FROM opere WHERE lower(trim(json_extract(data, '$.nome'))) = 'whisper') AND NOT EXISTS (SELECT 1 FROM edizioni WHERE id = 'whisper-variant');
