-- MyManga — «Volume 1 nel mondo» diventa «Volumi nel mondo»; gli elementi senza numero sono il volume 1
UPDATE edizioni SET data = json_set(data, '$.nome', 'Volumi nel mondo') WHERE json_extract(data, '$.tipo') = 'mondo' AND json_extract(data, '$.nome') = 'Volume 1 nel mondo';
UPDATE edizioni SET data = json_set(data, '$.items', json((SELECT json_group_array(json(CASE WHEN json_extract(value, '$.vol') IS NULL THEN json_set(value, '$.vol', 1) ELSE value END)) FROM json_each(edizioni.data, '$.items'))))
WHERE json_extract(data, '$.tipo') = 'mondo' AND json_array_length(json_extract(data, '$.items')) > 0;
