// Rete finta per i test (MOCK_NET=1): risponde come Open Library e Google Books, senza uscire su internet.
const jpeg = (size = 6000) => {
  const b = new Uint8Array(size);
  b.set([0xff, 0xd8, 0xff, 0xe0]);
  return b;
};
const js = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json' } });
import fs from 'node:fs';
import path from 'node:path';
export const calls = [];
const log = () => { if (process.env.DATA_DIR) fs.writeFileSync(path.join(process.env.DATA_DIR, 'calls.json'), JSON.stringify(calls)); };

const AC_PAGE = `<html><body><table>
<tr><td><a href="/edizione/9114/one-piece"><img class="cover" src="https://www.animeclick.it/images/Manga_Cover/One Piece 1.jpg" alt=""></a></td><td><a href="https://www.animeclick.it/edizione/9114/one-piece">One Piece  1</a> <span>Primo</span></td><td>3,90 &euro;</td></tr>
<tr><td><img src="https://www.animeclick.it/images/Manga_Cover/One Piece 2.jpg"></td><td><a href="https://www.animeclick.it/edizione/9115/one-piece">One Piece 2</a></td></tr>
<tr><td><img data-src="/immagini/manga/One_Piece/edizioni/One Piece New Edition-edizione-3112147-thumb-mini.jpg" src="/img/blank.gif"></td><td><a href="/edizione/3112147/one-piece-new-edition">One Piece New Edition 112</a></td></tr>
<tr><td><img src="https://www.animeclick.it/immagini/manga/One_Piece/edizioni/One Piece Gazzetta dello Sport-edizione-3083917.jpg"></td><td><a href="/edizione/3083917/x">One Piece (Gazzetta dello Sport) 1 (1&deg; Ristampa)</a></td></tr>
<tr><td><img src="https://www.animeclick.it/immagini/manga/One_Piece/edizioni/One Piece Gazzetta dello Sport-edizione-3068173.jpg"></td><td><a href="/edizione/3068173/x">One Piece (Gazzetta dello Sport) 1</a></td></tr>
<tr><td><img src="https://www.animeclick.it/immagini/manga/One_Piece/edizioni/One Piece Gazzetta dello Sport-edizione-3068174.jpg"></td><td><a href="/edizione/3068174/x">One Piece (Gazzetta dello Sport) 2</a></td></tr>
<tr><td><img src="https://www.animeclick.it/immagini/manga/One_Piece/edizioni/Strong World-edizione-1.jpg"></td><td><a href="/edizione/777/x">One Piece Strong World</a></td></tr>
<tr><td></td><td><a href="/edizione/9116/one-piece">One Piece 3</a></td></tr>
<tr><td><img src="https://www.animeclick.it/immagini/manga/One_Piece/edizioni/Stampede-edizione-12955.jpg"></td><td><a href="/edizione/12955/x">One Piece Il Film: Stampede - Anime Comics 1</a></td></tr>
<tr><td><img src="https://www.animeclick.it/immagini/manga/One_Piece/edizioni/One Piece Variant-edizione-5111.jpg"></td><td><a href="/edizione/5111/x">One Piece Variant 111</a></td></tr>
<tr><td><img src="https://www.animeclick.it/immagini/manga/One_Piece/edizioni/One Piece Limited Edition-edizione-5114.jpg"></td><td><a href="/edizione/5114/x">One Piece Limited Edition 114</a></td></tr>
</table></body></html>`;

// Frieren su AnimeClick: ricerca, scheda, edizioni, più un'anthology e un romanzo collegati
const FR = 'Frieren - Oltre la fine del viaggio';
const FR_SEARCH = `<html><body><h2>Opere</h2><div class="opera"><a href="https://www.animeclick.it/manga/32313/sousou-no-frieren"><img src="/x.jpg" alt="${FR}"></a> <a href="https://www.animeclick.it/manga/32313/sousou-no-frieren"><b>${FR}</b></a> Fumetto</div>
<div class="opera"><a href="https://www.animeclick.it/anime/45427/sousou-no-frieren">Frieren - Oltre la Fine del Viaggio</a> Animazione</div>
<div class="opera"><a href="/manga/54568/sousou-no-frieren-anthology">${FR} - Anthology</a> Fumetto</div>
<div class="opera"><a href="/novel/55602/shousetsu-sousou-no-frieren-zensou">${FR}: preludio</a> Light Novel</div>
<div class="opera"><a href="/manga/99999/altro-manga">Un altro manga con Frieren in copertina</a></div></body></html>`;
const FR_INFO = `<html><head><script>var x = "Storia finta";</script></head><body><nav>Volumi Storia</nav><h1>${FR}</h1><dl>
<dt>Titolo originale</dt><dd>Sōsō no Frieren</dd><dt>Nazionalità</dt><dd>Giappone</dd><dt>Casa Editrice</dt><dd>Shogakukan</dd>
<dt>Storia</dt><dd><a href="/autore/1">Kanehito Yamada</a></dd><dt>Disegni</dt><dd><a href="/autore/2">Tsukasa Abe</a></dd>
<dt>Categoria</dt><dd>Shounen</dd><dt>Anno</dt><dd>2020</dd><dt>Volumi</dt><dd>15</dd><dt>Capitoli</dt><dd>147</dd>
<dt>Stato in patria</dt><dd>in corso</dd><dt>Stato in Italia</dt><dd>in corso</dd><dt>Disponibilità</dt><dd>JPOP (compralo su <a href="#">Mangayo!</a>)</dd>
<dt>Valutazione</dt><dd>8,5</dd></dl></body></html>`;
// una serie qualsiasi del catalogo AnimeClick, aggiunta dalla ricerca
const KJ_SEARCH = '<html><div><a href="/manga/99001/kaiju-n-8">Kaiju No. 8</a> Fumetto</div><div><a href="/anime/7/kaiju-n-8">Kaiju No. 8</a></div><div><a href="/manga/99002/kaiju-n-8-b-side">Kaiju No. 8 B-Side</a></div></html>';
const KJ_INFO = '<html><div>Titolo originale: Kaijū 8-gō Nazionalità: Giappone Storia e disegni: Naoya Matsumoto Volumi: 15 Stato in patria: Completato Stato in Italia: In corso Disponibilità: Star Comics</div></html>';
const KJ_ED = '<html><table>' + [1, 2, 3].map((n) => `<tr><td><img src="https://www.animeclick.it/immagini/manga/Kaiju/k-${n}.jpg"></td><td><a href="/edizione/990${n}/kaiju">Kaiju No. 8 ${n}</a></td><td>5,90 &euro;</td></tr>`).join('') + '<tr><td><img src="https://www.animeclick.it/immagini/manga/Kaiju/kv-1.jpg"></td><td><a href="/edizione/9911/kaiju-v">Kaiju No. 8 Variant 1</a></td><td>7,90 &euro;</td></tr></table></html>';
const frRow = (id, t) => `<tr><td><img src="https://www.animeclick.it/immagini/manga/Frieren/edizioni/f-${id}.jpg"></td><td><a href="/edizione/${id}/frieren">${t}</a></td><td>6,50 &euro;</td></tr>`;
const FR_ED = `<table>${[1, 2, 3, 13, 14].map((n) => frRow(3089470 + n, `${FR}  ${n}`)).join('')}
${frRow(3089500, `${FR} Variant 1`)}${frRow(3090100, `${FR} Variant Popstore 3`)}${frRow(3090200, `${FR} - Edizione deluxe 1`)}
${frRow(18000, `${FR} - Art Works`)}${frRow(19410, `${FR} - Official Fanbook`)}${frRow(3089600, `${FR}  1 (1&deg; Ristampa)`)}</table>`;
const FR_ANTH = `<table>${frRow(4000001, `${FR} - Anthology`)}</table>`;
const FR_NOVEL = `<table>${frRow(4100001, `${FR}: preludio`)}</table>`;
// Star Comics: elenco di una serie (20 per pagina, con i consigliati in fondo) e scheda di un volume
const SC = {
  '/titoli-fumetti/one-piece': '<a href="/fumetto/one-piece-111-variant-cover-edition"></a><a href="/fumetto/one-piece-111">x</a><a href="/fumetto/blue-box-17">x</a><a href="/titoli-fumetti/one-piece?pagina=2">2</a>',
  '/titoli-fumetti/one-piece?pagina=2': '<a href="https://www.starcomics.com/fumetto/young-87-one-piece-2">x</a><a href="/fumetto/young-97-one-piece-12">x</a>',
  '/titoli-fumetti/one-piece-campus': [1, 2, 3, 4, 5, 6, 7].map((n) => `<a href="/fumetto/one-piece-campus-${n}">x</a>`).join(''),
};
const CAMPUS_ED = `<table>${[1, 6, 7, 8].map((n) => `<tr><td><img src="https://www.animeclick.it/immagini/manga/One_Piece_Gakuen/edizioni/c-${n}.jpg"></td><td><a href="/edizione/31066${n}0/one-piece-campus">One Piece Campus ${n}</a></td><td>6,50 &euro;</td></tr>`).join('')}</table>`;
const html = (t) => new Response(t, { headers: { 'content-type': 'text/html; charset=utf-8' } });

// Wikipedia (pagine "List of … chapters"), MangaUpdates e MANGA Plus
const li = (n) => Array.from({ length: n }, (_, i) => `<li><i>"Capitolo ${i}"</i></li>`).join('');
const volRow = (v, a, b) => `<tr style="text-align:center"><th scope="row" id="vol${v}" style="text-align:center">${v}</th><td>2020</td></tr><tr><td colspan="5"><div style="display:flex"><div><ol start="${a}">${li(Math.ceil((b - a + 1) / 2))}</ol></div><div><ol start="${a + Math.ceil((b - a + 1) / 2)}">${li(b - a + 1 - Math.ceil((b - a + 1) / 2))}</ol></div></div></td></tr><tr><td>Trama del volume con un elenco <ul><li>non numerato</li></ul></td></tr>`;
const WIKI_FR = `<div><p>Frieren is a manga.</p><table class="wikitable">${volRow(1, 1, 7)}${volRow(2, 8, 16)}${volRow(3, 17, 26)}</table><h2>Chapters not yet in tankōbon format</h2><ol start="27">${li(3)}</ol><h2>References</h2><ol class="references"><li>ref</li><li>ref</li></ol></div>`;
const WIKI_OP1 = `<table>${volRow(1, 1, 8)}${volRow(2, 9, 17)}</table>`;
const WIKI_OP2 = `<table><tr><th id="vol3">3</th></tr><tr><td><ol><li value="18">a</li><li>b</li><li>c</li></ol></td></tr></table>`;

export async function mockFetch(input, init = {}) {
  const url = new URL(typeof input === 'string' ? input : input.url);
  calls.push(url.href);
  log();
  const h = url.hostname, p = url.pathname;
  if (h === 'openlibrary.org' && p === '/isbn/9788822600011.json') return js({ title: 'One piece', subtitle: 'Vol. 12', publishers: ['Star Comics'], covers: [123] });
  if (h === 'openlibrary.org' && p.startsWith('/isbn/')) return js({ error: 'notfound' }, 404);
  if (h === 'www.googleapis.com' && url.searchParams.get('q') === 'isbn:9788822600011') {
    return js({ items: [{ volumeInfo: { title: 'One piece', subtitle: 'Vol. 12', authors: ['Eiichiro Oda'], publisher: 'Star Comics', publishedDate: '2002', imageLinks: { thumbnail: 'http://books.google.com/books/content?id=AAA&printsec=frontcover&img=1&zoom=1&edge=curl' } } }] });
  }
  if (h === 'www.googleapis.com') {
    const q = url.searchParams.get('q') || '';
    if (q.startsWith('isbn:')) return js({ totalItems: 0 });
    if (q === 'intitle:Dandadan 3') return js({ items: [
      { volumeInfo: { title: 'Dandadan', subtitle: 'Vol. 30', publisher: 'J-POP', imageLinks: { thumbnail: 'http://books.google.com/books/content?id=D30' } } },
      { volumeInfo: { title: 'Dandadan', subtitle: '3', publisher: 'J-POP', imageLinks: { thumbnail: 'http://books.google.com/books/content?id=D3' } } },
    ] });
    if (q === 'intitle:One Piece 7') return js({ items: [
      { volumeInfo: { title: 'One piece. New edition', subtitle: 'Vol. 7', publisher: 'Star Comics', imageLinks: { thumbnail: 'http://books.google.com/books/content?id=NE7' } } },
    ] });
    if (q.startsWith('intitle:')) return js({ totalItems: 0 });
    return js({ items: [{ volumeInfo: { title: 'Dandadan', subtitle: '3', publisher: 'J-POP', imageLinks: { thumbnail: 'http://books.google.com/books/content?id=DDD&img=1' }, industryIdentifiers: [{ type: 'ISBN_13', identifier: '9788834900000' }] } }] });
  }
  if (h === 'openlibrary.org' && p === '/search.json' && url.searchParams.get('title')) return js({ docs: [] });
  if (h === 'openlibrary.org' && p === '/search.json') return js({ docs: [{ title: 'Dandadan 3', cover_i: 456, isbn: ['9788834900000'] }] });
  if (h === 'covers.openlibrary.org' && p === '/b/id/123-M.jpg') return new Response(null, { status: 302, headers: { location: 'https://ia800100.us.archive.org/view/123.jpg' } });
  if (h === 'covers.openlibrary.org' && p === '/b/id/666-M.jpg') return new Response(null, { status: 302, headers: { location: 'https://evil.example/x.jpg' } });
  if (h === 'en.wikipedia.org' && url.searchParams.get('action') === 'opensearch') {
    const q = url.searchParams.get('search');
    if (q === 'List of Frieren chapters') return js([q, ['List of Frieren chapters'], [], []]);
    if (q === 'List of One Piece chapters') return js([q, ['List of One Piece chapters', 'List of One Piece chapters (1–186)', 'List of One Piece chapters (187–388)', 'List of One Piece episodes'], [], []]);
    return js([q, [], [], []]);
  }
  if (h === 'en.wikipedia.org' && url.searchParams.get('action') === 'parse') {
    const t = url.searchParams.get('page');
    const page = { 'List of Frieren chapters': WIKI_FR, 'List of One Piece chapters': '<p>See the lists below.</p>', 'List of One Piece chapters (1–186)': WIKI_OP1, 'List of One Piece chapters (187–388)': WIKI_OP2 }[t];
    return page ? js({ parse: { title: t, text: page } }) : js({ error: { code: 'missingtitle' } });
  }
  if (h === 'api.mangaupdates.com' && p === '/v1/series/search') {
    const q = JSON.parse(init.body || '{}').search || '';
    if (/frieren/i.test(q)) return js({ results: [{ record: { series_id: 111, title: 'Sousou no Frieren Anthology', type: 'Manga' } }, { record: { series_id: 222, title: 'Sousou no Frieren', type: 'Manga' } }, { record: { series_id: 333, title: 'Frieren', type: 'Novel' } }] });
    return js({ results: [] });
  }
  if (h === 'api.mangaupdates.com' && p === '/v1/series/222') return js({ series_id: 222, title: 'Sousou no Frieren', latest_chapter: 31, url: 'https://www.mangaupdates.com/series/x' });
  if (h === 'jumpg-webapi.tokyo-cdn.com' && url.searchParams.get('title_id') === '100020') return js({ success: { titleDetailView: { title: { titleId: 100020, name: 'One Piece' }, nextTimeStamp: 4102444800, chapterListGroup: [{ firstChapterList: [{ name: '#001', startTimeStamp: 1546300800 }], lastChapterList: [{ name: '#1168', chapterId: 1023168, startTimeStamp: 1764000000 }, { name: '#1170', chapterId: 1023170, subTitle: 'Capitolo', startTimeStamp: 1765000000 }] }] } } });
  if (h === 'jumpg-webapi.tokyo-cdn.com' && p === '/api/title_list/allV2') return js({ success: { allTitlesViewV2: { AllTitlesGroup: [{ theTitle: 'One Piece', titles: [{ titleId: 100020, name: 'One Piece', language: 'ENGLISH' }, { titleId: 100021, name: 'One Piece', language: 'SPANISH' }] }, { theTitle: 'One-Punch Man', titles: [{ titleId: 100009, name: 'One-Punch Man' }] }] } } });
  if (h === 'api.mangaupdates.com' && p === '/v1/releases/search') return js({ results: [{ record: { chapter: '30', release_date: '2026-11-24' } }, { record: { chapter: '31', release_date: '2026-12-01' } }] });
  if (h === 'www.starcomics.com' && p.startsWith('/files/immagini/fumetti-cover/')) return new Response(jpeg(20000), { headers: { 'content-type': 'image/jpeg' } });
  if (h === 'www.starcomics.com' && p === '/fumetto/one-piece-campus-1') return html('<meta property="og:image" content="https://www.starcomics.com/files/immagini/fumetti-cover/campus1-jpg-1" />'); // ufficiale ma minuscola
  if (h === 'www.starcomics.com' && p.startsWith('/fumetto/')) return html(`<meta property="og:image" content="https://www.starcomics.com/files/immagini/fumetti-cover/${p.slice(9)}-1200px" />`);
  if (h === 'www.starcomics.com') return SC[p + url.search] ? html(SC[p + url.search]) : new Response('Ops', { status: 404 });
  if (h === 'www.animeclick.it' && p === '/cerca' && url.searchParams.get('name') === 'One Piece Campus') return html('<a href="/manga/40562/one-piece-gakuen">One Piece Campus</a>');
  if (h === 'www.animeclick.it' && p === '/manga/40562/one-piece-gakuen/edizioni') return html(CAMPUS_ED);
  if (h === 'www.animeclick.it' && p === '/cerca' && /kaiju/i.test(url.searchParams.get('name') || '')) return html(KJ_SEARCH);
  if (h === 'www.animeclick.it' && p === '/manga/99001/kaiju-n-8') return html(KJ_INFO);
  if (h === 'www.animeclick.it' && p === '/manga/99001/kaiju-n-8/edizioni') return html(KJ_ED);
  if (h === 'www.animeclick.it' && p === '/cerca') return /frieren/i.test(url.searchParams.get('name') || '') ? html(FR_SEARCH) : html('<html><p>Nessun risultato</p></html>');
  if (h === 'www.animeclick.it' && p === '/manga/32313/sousou-no-frieren') return html(FR_INFO);
  if (h === 'www.animeclick.it' && p === '/manga/32313/sousou-no-frieren/edizioni') return html(FR_ED);
  if (h === 'www.animeclick.it' && p === '/manga/54568/sousou-no-frieren-anthology/edizioni') return html(FR_ANTH);
  if (h === 'www.animeclick.it' && p === '/novel/55602/shousetsu-sousou-no-frieren-zensou/edizioni') return html(FR_NOVEL);
  if (h === 'www.animeclick.it' && p.startsWith('/novel/')) return new Response('nope', { status: 404 });
  if (h === 'www.animeclick.it' && p === '/manga/9556/one-piece/edizioni') return new Response(AC_PAGE, { headers: { 'content-type': 'text/html; charset=utf-8' } });
  if (h === 'www.animeclick.it' && p.startsWith('/manga/')) return new Response('nope', { status: 404 });
  if (h === 'www.animeclick.it' && p === '/edizione/1996670/_') return new Response('<html><img src="/img/logo.png"><img class="cover" src="https://www.animeclick.it/immagini/manga/One_Piece_Blue_Deep/edizioni/One Piece Blue Deep-edizione-1996670.jpg"></html>', { headers: { 'content-type': 'text/html' } });
  if (h === 'www.animeclick.it' && p.endsWith('3112147.jpg')) return new Response('not found', { status: 404 });
  if (h === 'www.animeclick.it') return new Response(jpeg(8000), { headers: { 'content-type': 'image/jpeg' } });
  if (h === 'img2.libreriauniversitaria.it' && p === '/BIT/500/215/9788804792154.jpg') return new Response(jpeg(9000), { headers: { 'content-type': 'image/jpeg' } });
  if (h === 'img2.libreriauniversitaria.it') return new Response('nf', { status: 404 });
  if (h === 'ia800100.us.archive.org') return new Response(jpeg(7000), { headers: { 'content-type': 'image/jpeg' } });
  if (h === 'books.google.com') return new Response(jpeg(5000), { headers: { 'content-type': 'image/jpeg' } });
  if (h === 'covers.openlibrary.org') return new Response('not found', { status: 404 });
  throw new Error('Rete finta: indirizzo non previsto ' + url.href);
}
