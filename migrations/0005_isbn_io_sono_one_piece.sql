-- MyManga — codici dei volumi di "Io sono One Piece" (prima edizione cartonata e Oscar Ink in brossura)
UPDATE edizioni SET data = json_set(data, '$.isbns', json('{"1":"9788804792154","2":"9788804802273","3":"9788804812227"}'))
WHERE id = 'op-iosono-ink';
UPDATE edizioni SET data = json_set(data, '$.isbns', json_patch(COALESCE(json_extract(data, '$.isbns'), '{}'), '{"2":"9788804717102","3":"9788804721512"}'))
WHERE id = 'op-iosono';
-- le copertine dei vol. 2 e 3 Oscar Ink trovate in automatico erano quelle della prima edizione: si tolgono (le foto restano)
DELETE FROM covers WHERE id IN ('op-iosono-ink_2', 'op-iosono-ink_3') AND COALESCE(source, '') NOT IN ('foto', 'backup');
