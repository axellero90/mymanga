-- MyManga — One Piece 1 – 20th Anniversary Limited Edition – Gold (Star Comics, Lucca 2017, cover metallizzata oro) tra le variant del vol. 1
INSERT INTO edizioni (id, opera, data)
SELECT 'op-variant', 'one-piece', json_object('opera', 'one-piece', 'nome', 'Variant', 'tipo', 'variant', 'editore', 'Star Comics', 'lingua', 'Italiano', 'items', json('[]'), 'extra', json('[]'), 'ordine', 3)
WHERE EXISTS (SELECT 1 FROM opere WHERE id = 'one-piece')
  AND NOT EXISTS (SELECT 1 FROM edizioni WHERE opera = 'one-piece' AND json_extract(data, '$.tipo') = 'variant');
UPDATE edizioni SET data = json_set(data, '$.items', json('[]'))
WHERE opera = 'one-piece' AND json_extract(data, '$.tipo') = 'variant' AND json_type(data, '$.items') IS NOT 'array';
UPDATE edizioni SET data = json_insert(data, '$.items[#]', json_object('n', (SELECT COALESCE(MAX(json_extract(value, '$.n')), 0) + 1 FROM json_each(edizioni.data, '$.items')), 't', '20th Anniversary Limited Edition - Gold', 'vol', 1, 'isbn', '9788822607508', 'ed', 'Star Comics'))
WHERE id = (SELECT id FROM edizioni WHERE opera = 'one-piece' AND json_extract(data, '$.tipo') = 'variant' ORDER BY id LIMIT 1)
  AND NOT EXISTS (SELECT 1 FROM json_each(edizioni.data, '$.items') WHERE json_extract(value, '$.isbn') = '9788822607508' OR lower(json_extract(value, '$.t')) LIKE '%anniversary%gold%');
