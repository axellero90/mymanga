-- MyManga — Data Book di One Piece usciti in Italia (Star Comics): Yellow, Green, Blue Deep
UPDATE edizioni SET data = json_set(data, '$.items', json('[]'))
WHERE id = 'op-databook' AND json_type(data, '$.items') IS NOT 'array';
UPDATE edizioni SET data = json_insert(data, '$.items[#]', json_object('n', (SELECT COALESCE(MAX(json_extract(value, '$.n')), 0) + 1 FROM json_each(edizioni.data, '$.items')), 't', 'One Piece Yellow - Grand Elements', 'ed', 'Star Comics', 'isbn', ''))
WHERE id = 'op-databook' AND NOT EXISTS (SELECT 1 FROM json_each(edizioni.data, '$.items') WHERE lower(json_extract(value, '$.t')) LIKE '%yellow%');
UPDATE edizioni SET data = json_insert(data, '$.items[#]', json_object('n', (SELECT COALESCE(MAX(json_extract(value, '$.n')), 0) + 1 FROM json_each(edizioni.data, '$.items')), 't', 'One Piece Green - Secret Pieces', 'ed', 'Star Comics', 'isbn', '', 'acId', '1462206'))
WHERE id = 'op-databook' AND NOT EXISTS (SELECT 1 FROM json_each(edizioni.data, '$.items') WHERE lower(json_extract(value, '$.t')) LIKE '%green%');
UPDATE edizioni SET data = json_insert(data, '$.items[#]', json_object('n', (SELECT COALESCE(MAX(json_extract(value, '$.n')), 0) + 1 FROM json_each(edizioni.data, '$.items')), 't', 'One Piece Blue Deep - Characters World', 'ed', 'Star Comics', 'isbn', '9788864209562', 'acId', '1996670'))
WHERE id = 'op-databook' AND NOT EXISTS (SELECT 1 FROM json_each(edizioni.data, '$.items') WHERE lower(json_extract(value, '$.t')) LIKE '%deep%');
