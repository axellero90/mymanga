-- MyManga — codice (ISBN) conosciuto per volume: Io sono One Piece – Oscar Ink, vol. 1
UPDATE edizioni SET data = json_set(data, '$.isbns', json('{"1":"9788804792154"}'))
WHERE id = 'op-iosono-ink' AND json_extract(data, '$.isbns') IS NULL;
