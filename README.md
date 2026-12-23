# MyManga

La libreria dei miei manga: serie, edizioni (regolari, edicola, speciali, volume 1 nel mondo), volumi, variant, copertine.
Stesso sistema di Conta Soldi, Rimborsi Salute e Utility360: Cloudflare Workers + D1, nessuna dipendenza npm.
Dal telefono si salva sulla schermata Home e si apre come un'app.

## Cosa fa

- **Libreria**: per ogni serie le edizioni; per ogni edizione i volumi in griglia di copertine o in lista. Spunta rapida per segnarne tanti.
- **Volume**: versioni (regolare, variant, limited…), posseduto o desiderato, prezzo, data d'acquisto, letto, ISBN, note.
- **Copertine**: in grigio se il volume manca, a colori se ce l'hai. «Cerca copertina» le trova da sola (dall'ISBN o con una ricerca su Google Books e Open Library) oppure si scatta una foto. Le immagini si salvano nel database.
- **Scanner**: legge il codice a barre sul retro con la fotocamera, cerca titolo e copertina e propone serie, edizione e numero. Sui telefoni senza lettore integrato (iPhone) carica il lettore ZXing da jsDelivr.
- Mancanti e wishlist, statistiche, backup e ripristino, esportazione per Excel.

## Provarla sul computer

Serve **Node.js 22.5 o superiore**.

```bash
npm run dev               # http://localhost:8787 — al primo avvio crei l'accesso
MOCK_NET=1 npm run dev    # come sopra, con risposte finte al posto di Open Library e Google Books
npm test                  # test automatici dei flussi
```

## Pubblicare su Cloudflare (da GitHub)

Una volta sola, nel pannello Cloudflare:

1. **D1 → Crea database** `mymanga` (fatto: l'ID è già in `wrangler.toml`).
2. **Workers & Pages → Crea → Importa un repository** da GitHub (`axellero90/mymanga`), nome progetto `mymanga`,
   comando di build `npm run build`, comando di deploy `npx wrangler deploy`.
3. Apri `https://mymanga.<sottodominio>.workers.dev` e crea subito l'accesso: al primo avvio carica il catalogo di partenza.
   Per portare i dati della prima versione: *Altro → Ripristina backup*.

Facoltativo: una chiave di Google Books (variabile `GOOGLE_BOOKS_KEY`) alza il limite di ricerche giornaliere.

## Struttura

```
src/worker.js     instradamento e intestazioni di sicurezza
src/auth.js       accesso (un solo utente), sessioni, password
src/library.js    serie, edizioni, copie
src/covers.js     copertine, ricerca ISBN e copertine (Open Library, Google Books)
src/starcomics.js copertine ufficiali in alta definizione per l'anteprima
src/backup.js     backup e ripristino (stesso formato della prima versione)
src/seed.js       catalogo di partenza
public/           interfaccia (HTML/CSS/JS senza dipendenze)
dev/server.mjs    server locale che simula D1
test/             test end-to-end e rete finta
```
