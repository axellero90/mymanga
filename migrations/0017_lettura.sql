-- MyManga — lettura: le edizioni che raccolgono più volumi in uno non seguono il segnalibro della serie
UPDATE edizioni SET data = json_set(data, '$.lett', json('false')) WHERE id IN ('op-iosono', 'op-iosono-ink') AND json_extract(data, '$.lett') IS NULL;
