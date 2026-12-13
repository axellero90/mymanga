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
