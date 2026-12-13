-- MyManga — la sezione "Color Book" di One Piece si chiama "Color Walk" (il vero titolo degli artbook)
UPDATE edizioni SET data = json_set(data, '$.nome', 'Color Walk')
WHERE opera = 'one-piece' AND lower(trim(json_extract(data, '$.nome'))) = 'color book';
