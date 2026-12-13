-- MyManga — One Piece Wanted! (Star Comics, raccolta delle storie brevi di Oda prima di One Piece) nei volumi speciali
UPDATE edizioni SET data = json_set(data, '$.items', json('[]'))
WHERE id = (SELECT id FROM edizioni WHERE opera = 'one-piece' AND (id = 'op-speciali' OR lower(trim(json_extract(data, '$.nome'))) = 'volumi speciali') ORDER BY id = 'op-speciali' DESC, id LIMIT 1)
  AND json_type(data, '$.items') IS NOT 'array';
UPDATE edizioni SET data = json_insert(data, '$.items[#]', json_object('n', (SELECT COALESCE(MAX(json_extract(value, '$.n')), 0) + 1 FROM json_each(edizioni.data, '$.items')), 't', 'One Piece Wanted!', 'ed', 'Star Comics', 'isbn', ''))
WHERE id = (SELECT id FROM edizioni WHERE opera = 'one-piece' AND (id = 'op-speciali' OR lower(trim(json_extract(data, '$.nome'))) = 'volumi speciali') ORDER BY id = 'op-speciali' DESC, id LIMIT 1)
  AND NOT EXISTS (SELECT 1 FROM json_each(edizioni.data, '$.items') WHERE lower(json_extract(value, '$.t')) LIKE '%wanted%');
