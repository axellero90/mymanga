-- MyManga — "Io sono One Piece": due edizioni da 3 volumi (Mondadori), non due libri singoli tra i volumi speciali
INSERT INTO edizioni (id, opera, data)
SELECT 'op-iosono', 'one-piece', json_object('opera', 'one-piece', 'nome', 'Io sono One Piece', 'tipo', 'regolare', 'editore', 'Mondadori', 'lingua', 'Italiano', 'usciti', 3, 'previsti', 3, 'stato', 'Completa', 'colore', '#151515', 'note', 'I primi volumi di One Piece in formato grande cartonato (dal 2018). Scansiona il codice di ogni volume per titolo e copertina.', 'verifica', json('true'), 'ordine', 5, 'items', json('[]'), 'extra', json('[]'))
WHERE EXISTS (SELECT 1 FROM opere WHERE id = 'one-piece') AND NOT EXISTS (SELECT 1 FROM edizioni WHERE id = 'op-iosono');
INSERT INTO edizioni (id, opera, data)
SELECT 'op-iosono-ink', 'one-piece', json_object('opera', 'one-piece', 'nome', 'Io sono One Piece – Oscar Ink', 'tipo', 'regolare', 'editore', 'Mondadori · Oscar Ink', 'lingua', 'Italiano', 'usciti', 3, 'previsti', 3, 'stato', 'Completa', 'colore', '#151515', 'note', 'Edizione Oscar Ink (dal 2024). Vol. 1: ISBN 9788804792154. Scansiona il codice di ogni volume per titolo e copertina.', 'verifica', json('true'), 'ordine', 6, 'items', json('[]'), 'extra', json('[]'))
WHERE EXISTS (SELECT 1 FROM opere WHERE id = 'one-piece') AND NOT EXISTS (SELECT 1 FROM edizioni WHERE id = 'op-iosono-ink');
-- tolgo i due elementi sbagliati da "Volumi speciali", solo se non ci sono già copie o copertine collegate
UPDATE edizioni SET data = json_set(data, '$.items', (SELECT json_group_array(json(value)) FROM json_each(edizioni.data, '$.items') WHERE json_extract(value, '$.t') NOT LIKE 'Io sono One Piece%'))
WHERE id = 'op-speciali'
  AND NOT EXISTS (SELECT 1 FROM copie WHERE ed = 'op-speciali' AND json_extract(copie.data, '$.n') IN (1, 2))
  AND NOT EXISTS (SELECT 1 FROM covers WHERE id IN ('op-speciali_1', 'op-speciali_2'));
