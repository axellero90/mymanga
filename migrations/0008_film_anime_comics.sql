-- MyManga — fumetti dei film di One Piece (Anime Comics, Star Comics) nell'edizione "Film": Strong World, Stampede, Red
INSERT INTO edizioni (id, opera, data)
SELECT 'op-film', 'one-piece', json_object('opera', 'one-piece', 'nome', 'Film', 'tipo', 'speciale', 'editore', 'Star Comics', 'lingua', 'Italiano', 'items', json('[]'), 'extra', json('[]'), 'ordine', 9)
WHERE EXISTS (SELECT 1 FROM opere WHERE id = 'one-piece')
  AND NOT EXISTS (SELECT 1 FROM edizioni WHERE opera = 'one-piece' AND lower(trim(json_extract(data, '$.nome'))) IN ('film', 'film e anime comics', 'anime comics'));
UPDATE edizioni SET data = json_set(data, '$.items', json('[]'))
WHERE opera = 'one-piece' AND lower(trim(json_extract(data, '$.nome'))) IN ('film', 'film e anime comics', 'anime comics') AND json_type(data, '$.items') IS NOT 'array';
UPDATE edizioni SET data = json_insert(data, '$.items[#]', json_object('n', (SELECT COALESCE(MAX(json_extract(value, '$.n')), 0) + 1 FROM json_each(edizioni.data, '$.items')), 't', 'Strong World: Il Film - Avventura sulle isole volanti - Anime Comics 1', 'ed', 'Star Comics', 'isbn', ''))
WHERE id = (SELECT id FROM edizioni WHERE opera = 'one-piece' AND lower(trim(json_extract(data, '$.nome'))) IN ('film', 'film e anime comics', 'anime comics') ORDER BY id LIMIT 1)
  AND NOT EXISTS (SELECT 1 FROM json_each(edizioni.data, '$.items') WHERE lower(json_extract(value, '$.t')) LIKE '%strong world%1');
UPDATE edizioni SET data = json_insert(data, '$.items[#]', json_object('n', (SELECT COALESCE(MAX(json_extract(value, '$.n')), 0) + 1 FROM json_each(edizioni.data, '$.items')), 't', 'Strong World: Il Film - Avventura sulle isole volanti - Anime Comics 2', 'ed', 'Star Comics', 'isbn', ''))
WHERE id = (SELECT id FROM edizioni WHERE opera = 'one-piece' AND lower(trim(json_extract(data, '$.nome'))) IN ('film', 'film e anime comics', 'anime comics') ORDER BY id LIMIT 1)
  AND NOT EXISTS (SELECT 1 FROM json_each(edizioni.data, '$.items') WHERE lower(json_extract(value, '$.t')) LIKE '%strong world%2');
UPDATE edizioni SET data = json_insert(data, '$.items[#]', json_object('n', (SELECT COALESCE(MAX(json_extract(value, '$.n')), 0) + 1 FROM json_each(edizioni.data, '$.items')), 't', 'Il Film: Stampede - Anime Comics 1', 'ed', 'Star Comics', 'isbn', ''))
WHERE id = (SELECT id FROM edizioni WHERE opera = 'one-piece' AND lower(trim(json_extract(data, '$.nome'))) IN ('film', 'film e anime comics', 'anime comics') ORDER BY id LIMIT 1)
  AND NOT EXISTS (SELECT 1 FROM json_each(edizioni.data, '$.items') WHERE lower(json_extract(value, '$.t')) LIKE '%stampede%1');
UPDATE edizioni SET data = json_insert(data, '$.items[#]', json_object('n', (SELECT COALESCE(MAX(json_extract(value, '$.n')), 0) + 1 FROM json_each(edizioni.data, '$.items')), 't', 'Il Film: Stampede - Anime Comics 2', 'ed', 'Star Comics', 'isbn', ''))
WHERE id = (SELECT id FROM edizioni WHERE opera = 'one-piece' AND lower(trim(json_extract(data, '$.nome'))) IN ('film', 'film e anime comics', 'anime comics') ORDER BY id LIMIT 1)
  AND NOT EXISTS (SELECT 1 FROM json_each(edizioni.data, '$.items') WHERE lower(json_extract(value, '$.t')) LIKE '%stampede%2');
UPDATE edizioni SET data = json_insert(data, '$.items[#]', json_object('n', (SELECT COALESCE(MAX(json_extract(value, '$.n')), 0) + 1 FROM json_each(edizioni.data, '$.items')), 't', 'Film: Red - Anime Comics 1', 'ed', 'Star Comics', 'isbn', ''))
WHERE id = (SELECT id FROM edizioni WHERE opera = 'one-piece' AND lower(trim(json_extract(data, '$.nome'))) IN ('film', 'film e anime comics', 'anime comics') ORDER BY id LIMIT 1)
  AND NOT EXISTS (SELECT 1 FROM json_each(edizioni.data, '$.items') WHERE lower(json_extract(value, '$.t')) LIKE '%red - anime comics%1');
UPDATE edizioni SET data = json_insert(data, '$.items[#]', json_object('n', (SELECT COALESCE(MAX(json_extract(value, '$.n')), 0) + 1 FROM json_each(edizioni.data, '$.items')), 't', 'Film: Red - Anime Comics 2', 'ed', 'Star Comics', 'isbn', ''))
WHERE id = (SELECT id FROM edizioni WHERE opera = 'one-piece' AND lower(trim(json_extract(data, '$.nome'))) IN ('film', 'film e anime comics', 'anime comics') ORDER BY id LIMIT 1)
  AND NOT EXISTS (SELECT 1 FROM json_each(edizioni.data, '$.items') WHERE lower(json_extract(value, '$.t')) LIKE '%red - anime comics%2');
