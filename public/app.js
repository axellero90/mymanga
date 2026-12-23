import { scanDialog } from '/scan.js';

// MyManga — interfaccia (JavaScript senza dipendenze; il lettore di codici a barre di riserva arriva da jsDelivr solo se serve)

// ======================= versioni =======================
const CHANGELOG = [
  {
    version: '1.25.1', date: '2026-12-23', title: 'Copertine ufficiali troppo piccole',
    groups: [['Copertine', [
      'Tenendo premuto su alcuni volumi (molti One Piece tra il 45 e il 94, One Piece Party 1-5) la copertina ufficiale era più piccola di quella normale: ora l\'app non la usa più.',
    ]]],
  },
  {
    version: '1.25', date: '2026-12-23', title: 'Copertine nitide e ferme',
    groups: [['Copertine', [
      'Le copertine non si ricaricano più a ogni aggiornamento o quando torni nell\'app: quelle già caricate restano al loro posto.',
      'Tenendo premuto su un volume Star Comics arriva la copertina ufficiale in alta definizione (1200 px), e l\'anteprima è più grande. Le foto fatte da te non cambiano.',
    ]], ['Spin-off', [
      '«Aggiorna da AnimeClick» trova anche i volumi nuovi degli spin-off che hai già (One Piece Campus, Party…), che su AnimeClick hanno una scheda a parte. Prima non li proponeva.',
      'Inserito il codice ISBN di One Piece Campus 7.',
    ]]],
  },
  {
    version: '1.24', date: '2026-12-20', title: 'Qualsiasi serie da AnimeClick',
    groups: [['Libreria', [
      'Nuovo «+ Aggiungi da AnimeClick»: cerchi il titolo e la serie arriva in un tocco con tutte le edizioni italiane, le variant e i volumi speciali. Le prime copertine si scaricano da sole.',
      'Se cerchi nella libreria una serie che non hai, c\'è subito il pulsante per cercarla su AnimeClick.',
    ]], ['Scanner', [
      'Dopo una scansione, «Serie non in libreria? Cercala su AnimeClick» aggiunge la serie e torna alla scheda, pronta per scegliere volume o variant.',
    ]]],
  },
  {
    version: '1.23', date: '2026-12-20', title: 'Whisper di Virand',
    groups: [['Libreria', [
      'Nuova serie Whisper di Virand (Mangasenpai), che non c\'è su AnimeClick: edizione regolare con i volumi 1 e 2, e le variant (vol. 1 Variant di Hagane, Variant Lucca 2026, Variant Christmas; vol. 2 Variant).',
      'Prezzi e codici ISBN trovati in rete sono già inseriti; tocca i volumi che hai per segnarli.',
    ]], ['Copertine', [
      'Le copertine indicate nei dati (dai siti di editore e negozi) si scaricano da sole al primo avvio.',
      'Nelle serie senza AnimeClick, «Cerca le copertine che mancano» non chiede più il link di AnimeClick se le copertine sono già indicate.',
    ]]],
  },
  {
    version: '1.22.1', date: '2026-12-20', title: 'Variant scansionate: copertine subito',
    groups: [['Scanner', [
      'Dopo una scansione, se scegli un\'edizione di variant vedi subito le copertine delle variant che hai in libreria al posto dell\'elenco a tendina: tocchi quella in mano e le colleghi il codice.',
      'Se non c\'è, «Non c\'è? Cercala su AnimeClick» apre tutte le variant della serie; resta anche «Aggiungila a mano».',
      'Nella griglia di AnimeClick le variant che hai già usano la copertina salvata nell\'app.',
    ]]],
  },
  {
    version: '1.22', date: '2026-12-20', title: 'Variant scansionate con la copertina',
    groups: [['Scanner', [
      'Dopo una scansione c\'è il pulsante «È una variant»: mostra tutte le variant della serie che ci sono su AnimeClick, con la copertina e il prezzo.',
      'Tocchi quella che hai in mano e viene aggiunta con copertina e prezzo di AnimeClick, collegata al codice scansionato: la volta dopo la scansione la apre subito.',
      'Se la variant era già in libreria senza codice, il tocco le collega solo il codice, senza doppioni.',
      'Serve per le variant nuove o in esclusiva (per esempio quelle Mangaverse), che le banche dati dei libri non conoscono.',
    ]]],
  },
  {
    version: '1.21.2', date: '2026-12-14', title: 'Cerca copertina con ISBN ed editore',
    groups: [['Copertine', [
      '«Cerca copertina» cerca prima con l\'ISBN del volume; sotto ci sono altre ricerche pronte da toccare (serie + numero + editore, per esempio «One Piece 1 Planeta Cómic»).',
      'Se scrivi un ISBN la ricerca guarda anche le copertine di Amazon, che ha molte edizioni straniere.',
      'Anche la copertina automatica, quando le banche dati dei libri non la hanno, prova Amazon con l\'ISBN.',
    ]]],
  },
  {
    version: '1.21.1', date: '2026-12-14', title: 'Lingue raggruppate',
    groups: [['Volumi nel mondo', [
      'Nella finestra di un volume, le lingue con più edizioni stanno insieme come l\'italiano: per esempio «Inglese · ne hai 1 su 3 · Stati Uniti, Regno Unito». Toccandola vedi tutte le edizioni di quella lingua, con il loro ISBN.',
      'Sulla copertina del volume il numero conta le lingue, non i libri.',
    ]]],
  },
  {
    version: '1.21', date: '2026-12-14', title: 'One Piece vol. 1 in tutte le lingue',
    groups: [['Volumi nel mondo', [
      'In «Volumi nel mondo» di One Piece c\'è il pulsante «+ Tutte le lingue del vol. 1»: aggiunge in grigio (da avere) 26 edizioni del volume 1 da 23 paesi, ognuna con editore e ISBN.',
      'Le lingue che avevi già (come il cinese) non vengono doppiate: ricevono solo l\'ISBN se mancava.',
      'Dopo averle aggiunte l\'app cerca da sola le copertine (Open Library e Google Libri); per quelle che non trova usa «Cerca copertina» o una foto.',
      'Le edizioni 3 in 1 (catalano, portoghese, russo Azbuka) contano per i volumi 1–3.',
    ]]],
  },
  {
    version: '1.20', date: '2026-12-14', title: 'Volumi nel mondo con l\'italiano',
    groups: [['Volumi nel mondo', [
      'Si vedono solo i volumi che hai in almeno una lingua: niente più copertine vuote per i volumi che non hai.',
      'L\'italiano si aggiunge da solo: se hai il volume 1 in una delle tue edizioni italiane (regolari, edicola o variant), compare con la bandiera 🇮🇹.',
      'Nella finestra del volume c\'è «Italiano · N copie»: toccandolo vedi tutti i volumi 1 che hai in italiano, e da lì apri la loro edizione.',
    ]]],
  },
  {
    version: '1.19', date: '2026-12-14', title: 'Leggere ogni serie',
    groups: [['Lettura', [
      'In tutte le serie ci sono i pulsanti 🇬🇧 Inglese e 🇮🇹 Italiano. Se manca il link, il pulsante dice «+ aggiungi il link»: lo tocchi, incolli il link di un capitolo qualsiasi (per esempio da One Piece Power) e da lì in poi apre sempre il capitolo da leggere.',
      'Per l\'inglese basta il link della serie su MANGA Plus: i capitoli li trova l\'app.',
    ]]],
  },
  {
    version: '1.18.3', date: '2026-12-14', title: 'Controllo MANGA Plus',
    groups: [['Lettura', [
      'In «Ho letto fino a…» c\'è scritto se MANGA Plus risponde: se sì il pulsante inglese apre il capitolo, se no la pagina della serie (con il motivo).',
      'Se MANGA Plus non risponde, l\'app prova un secondo indirizzo.',
    ]]],
  },
  {
    version: '1.18.2', date: '2026-12-14', title: 'Pulsante inglese',
    groups: [['Correzioni', [
      'Il pulsante 🇬🇧 Inglese di One Piece non compariva: le serie non si riaggiornavano con le novità della 1.18. Ora si aggiornano da sole all\'apertura e One Piece è sempre collegato a MANGA Plus.',
    ]]],
  },
  {
    version: '1.18.1', date: '2026-12-14', title: 'Capitoli usciti e link italiano',
    groups: [['Lettura', [
      'Il pulsante 🇮🇹 Italiano di One Piece apre il capitolo giusto su onepiecepower.net.',
      'Non puoi più segnare come letto un capitolo non ancora uscito: quando sei in pari, al posto del pulsante c\'è «In pari» con quando esce il prossimo. Vale anche per «Ho letto fino a…».',
    ]]],
  },
  {
    version: '1.18', date: '2026-12-14', title: 'Leggi il prossimo capitolo',
    groups: [['Lettura', [
      'Nella scheda della serie c\'è «Da leggere · Capitolo 1201» con due pulsanti: 🇬🇧 Inglese su MANGA Plus (apre proprio quel capitolo) e 🇮🇹 Italiano su One Piece Power. Aprendolo il capitolo risulta letto; se non lo leggi tocca −1.',
      'Il link italiano si cambia in «Ho letto fino a…» per ogni serie; se ci scrivi {cap} diventa il numero del capitolo.',
      'Nuovo anello che mostra quanto hai letto dei capitoli usciti, con al centro quanti te ne mancano; si riempie con un\'animazione quando apri la serie.',
      'Capitolo grande con accanto l\'ultimo uscito (1200/1201), e il pulsante dice quale capitolo segni: «Letto il 1201».',
    ]], ['Correzioni', [
      'In Libreria One Piece segnava «Letto tutto» con un capitolo ancora da leggere: ora dice 99%.',
      'One Piece viene collegato da solo a MANGA Plus.',
    ]]],
  },
  {
    version: '1.17', date: '2026-12-14', title: 'Libreria nuova',
    groups: [['Libreria', [
      'Le serie non hanno più il riquadro bianco: tre copertine grandi a ventaglio, con sotto un alone dei colori della copertina.',
      'In alto i numeri hanno le loro icone e all\'apertura salgono contando.',
      'La barra sotto ogni serie è più spessa, sfumata, e si riempie con un\'animazione; verde quando hai tutto.',
    ]], ['App', [
      'Accanto a MyManga c\'è la nuova icona, con il pallino giallo che compare con un piccolo salto.',
    ]]],
  },
  {
    version: '1.16.1', date: '2026-12-14', title: 'Nuova icona',
    groups: [['App', [
      'Nuova icona nello stile delle altre app: tre volumi bianchi su fondo nero con il pallino giallo. Sull\'iPhone, per vederla, togli l\'app dalla schermata Home e aggiungila di nuovo.',
    ]]],
  },
  {
    version: '1.16', date: '2026-12-14', title: 'Quanto hai letto',
    groups: [['Libreria', [
      'In basso a sinistra di ogni serie c\'è la percentuale di lettura, per esempio «Letto 35%»; «Letto tutto» in verde se l\'hai finita.',
      'Si calcola sui capitoli se l\'app conosce l\'ultimo uscito, altrimenti sui volumi. Compare solo nelle serie in cui hai segnato a che punto sei.',
    ]]],
  },
  {
    version: '1.15', date: '2026-12-14', title: 'Conteggio delle serie',
    groups: [['Libreria', [
      'Il conteggio sotto ogni serie somma i volumi di tutte le edizioni, variant, speciali e volumi nel mondo compresi: per Kaiju n.8 sono 22 (16 + 1 + 4 + 1).',
      'Una variant che hai conta: con 2 variant su 4 vedi 2/22.',
    ]]],
  },
  {
    version: '1.14', date: '2026-12-14', title: 'Letto tutto',
    groups: [['Lettura', [
      'Se una serie è conclusa e hai letto l\'ultimo volume, la scheda Lettura mostra «16/16» con il badge verde «letto tutto», senza i pulsanti dei capitoli. Anche nelle statistiche compare «letto tutto».',
    ]], ['Correzioni', [
      'Non compare più «Sei al capitolo 1» quando hai segnato i volumi letti ma l\'app non conosce i capitoli: conta il volume.',
      'Se l\'app non conosce i capitoli dei volumi, «+1 capitolo» ti chiede a che capitolo sei invece di ripartire da 1.',
    ]]],
  },
  {
    version: '1.13.1', date: '2026-12-14', title: 'Elenco edizioni più pulito',
    groups: [['Serie', [
      'Sotto il nome dell\'edizione non c\'è più «1 di 110»: il conteggio resta solo nel riquadro a destra.',
    ]]],
  },
  {
    version: '1.13', date: '2026-12-14', title: 'Edizioni in un colpo d\'occhio',
    groups: [['Serie', [
      'Nuova grafica dell\'elenco delle edizioni: un ventaglio con tre copertine (a colori quelle che hai, in grigio quelle che mancano), il nome, la barra di avanzamento e il conteggio «105/112» in evidenza.',
      'Le edizioni complete hanno il conteggio in verde con la spunta.',
    ]]],
  },
  {
    version: '1.12.4', date: '2026-12-14', title: 'Volumi nel mondo: più volumi in uno',
    groups: [['Volumi nel mondo', [
      'Un libro straniero che raccoglie più volumi (come l\'edizione 3 in 1 americana di One Piece, volumi 1-2-3) si segna con «Dal volume» e «Al volume».',
      'Compare in ognuno dei volumi che contiene, con «Vol. 1–3 · 3 in 1» sotto la bandiera, ma conta come un libro solo.',
    ]]],
  },
  {
    version: '1.12.3', date: '2026-12-14', title: 'Bundle One Piece 104 + Detective Conan 102',
    groups: [['One Piece', ['«Over 100 Miracle Talk» è il libretto del bundle One Piece 104 + Detective Conan 102: ora è una variant del vol. 104 nelle Variant (tua, con la stessa copertina) e non è più tra i Volumi speciali.']]],
  },
  {
    version: '1.12.2', date: '2026-12-14', title: 'Over 100 Miracle Talk',
    groups: [['One Piece', ['Aggiunto nei Volumi speciali «Over 100 Miracle Talk» (Gosho Aoyama × Eiichiro Oda, Star Comics), segnato come tuo, con la copertina che hai mandato.']]],
  },
  {
    version: '1.12.1', date: '2026-12-14', title: 'Carica da AnimeClick più sicuro',
    groups: [
      ['Correzioni', [
        '«Carica da AnimeClick» non rimette più nelle Variant o negli speciali i volumi che hai già in un\'altra sezione (anche se li avevi spostati o tolti), e non crea edizioni nuove con volumi che hai già.',
        'Dopo un caricamento compare «Annulla ultimo caricamento»: rimette le sezioni esattamente com\'erano prima.',
      ]],
      ['Ripara', [
        'Se nella serie ci sono doppioni lasciati da un caricamento, in cima alla pagina della serie compare un avviso: ti mostra l\'elenco e togli solo quelli che spunti. Le tue sezioni restano come le hai fatte.',
      ]],
    ],
  },
  {
    version: '1.12', date: '2026-12-14', title: 'Lettura: date dei capitoli e nuova grafica',
    groups: [
      ['Lettura', [
        'Il riquadro Lettura è stato ridisegnato: capitolo grande, quanti ne hai da leggere in evidenza (o «in pari»), e due schede con l\'ultimo uscito e il prossimo.',
        'Ultimo capitolo uscito con la data («lun 8 dic · 6 giorni fa») e, per le serie su MANGA Plus, quando esce il prossimo, con giorno, ora e quanti giorni mancano.',
        'L\'app collega da sola la serie a MANGA Plus se la trova lì (per esempio One Piece). Se non la vuoi, svuota il campo in «Ho letto fino a…».',
        'Per le serie che non sono su MANGA Plus la data dell\'ultimo capitolo arriva da MangaUpdates.',
      ]],
    ],
  },
  {
    version: '1.11.4', date: '2026-12-14', title: 'Swipe per tornare indietro',
    groups: [['Navigazione', ['Trascina il dito dal bordo sinistro dello schermo verso destra per tornare indietro (dall\'edizione alla serie, dalla serie alla libreria), come nelle app dell\'iPhone.']]],
  },
  {
    version: '1.11.3', date: '2026-12-14', title: 'Niente doppioni da AnimeClick',
    groups: [['Correzioni', [
      'Nelle finestre con più volumi (gruppi, variant, volumi nel mondo) ogni copertina ha «Modifica» ed «Elimina».',
      'AnimeClick non ripropone più un volume che hai già con un titolo scritto diversamente (per esempio «One Piece Film Z» e «Z: Il Film - Anime Comics»): conta il numero e le parole che lo distinguono.',
      'I doppioni già aggiunti si uniscono da soli quando apri la sezione: resta il tuo, con copertina, copie e prezzi, e prende il collegamento ad AnimeClick.',
    ]]],
  },
  {
    version: '1.11.2', date: '2026-12-14', title: 'Aggiorna da AnimeClick in ogni edizione',
    groups: [['Edizioni', [
      '«Aggiorna da AnimeClick» c\'è in tutte le edizioni, non solo nelle variant.',
      'Edizioni normali: aggiorna il totale dei volumi usciti, i prezzi di listino e scarica le copertine che mancano (la prima volta ti chiede quale edizione di AnimeClick è).',
      'Film, speciali e spin-off: ti mostra i volumi di AnimeClick che non hai ancora in libreria, già spuntati quelli che sembrano di quella sezione; scegli tu cosa aggiungere e scarica le copertine.',
    ]]],
  },
  {
    version: '1.11.1', date: '2026-12-14', title: 'Copertine ingrandite più nitide',
    groups: [['Copertine', [
      'Tenendo premuta una copertina la vedi sempre a colori, anche se non ce l\'hai.',
      'Quando la ingrandisci l\'app cerca da sola una versione più grande (AnimeClick, Open Library, Google Books) e, se la trova, la sostituisce: la vedi più nitida subito e anche in libreria.',
      'Le copertine nuove si scaricano già nel formato più grande disponibile.',
    ]]],
  },
  {
    version: '1.11', date: '2026-12-14', title: 'Volumi nel mondo',
    groups: [['Volumi nel mondo', [
      '«Volume 1 nel mondo» diventa «Volumi nel mondo»: la collezione va dal volume 1 all\'ultimo uscito, come un\'edizione normale.',
      'Tocchi un numero e si apre la raccolta di quel volume in tutte le lingue: bandierina in alto a sinistra sulla copertina e il nome del paese sotto.',
      'Ogni elemento ha lingua, paese e numero del volume; il paese lo propone l\'app dalla lingua e lo puoi cambiare. Da ogni volume aggiungi una lingua nuova con «+ Lingua».',
    ]]],
  },
  {
    version: '1.10.2', date: '2026-12-14', title: 'Quanto vale su eBay e Vinted',
    groups: [['Volume', [
      'Nella scheda di ogni volume i pulsanti «Venduti su eBay» e «Cerca su Vinted»: aprono la ricerca già pronta (su eBay solo gli oggetti venduti), così vedi i prezzi veri e scrivi il valore attuale.',
    ]]],
  },
  {
    version: '1.10.1', date: '2026-12-14', title: 'Prezzi con la virgola',
    groups: [['Correzioni', ['Nei prezzi (listino, acquisto, valore) ora puoi scrivere i decimali con la virgola, come 6,50.']]],
  },
  {
    version: '1.10', date: '2026-12-14', title: 'Listino, acquisto e valore',
    groups: [
      ['Volume', [
        'Al posto di «Prezzo pagato» ci sono tre prezzi: listino (quello di copertina), acquisto (quanto l\'hai pagato tu) e valore attuale.',
        'Il prezzo di listino arriva da AnimeClick per le edizioni collegate; lo puoi sempre correggere.',
      ]],
      ['Statistiche', [
        'Nuova sezione «Valore della collezione»: speso, valore di listino, valore attuale e quanto ci guadagni o perdi.',
        'Elenco dei volumi che oggi valgono più di quanto li hai pagati. Anche l\'esportazione per Excel ha listino e valore.',
      ]],
    ],
  },
  {
    version: '1.9.6', date: '2026-12-14', title: 'Volumi in più parti',
    groups: [['Volumi speciali', [
      'Nei volumi speciali (film, romanzi, artbook…) puoi indicare «Volume n.» e «Volumi in tutto»: per esempio One Piece Film Z, volume 2 di 2.',
      'Se scrivi quanti sono in tutto, l\'app aggiunge da sola quelli che mancano (in grigio, da collezionare) e li raggruppa in un\'unica copertina «2 VOL».',
    ]]],
  },
  {
    version: '1.9.5', date: '2026-12-14', title: 'Torni dove eri',
    groups: [['Correzioni', [
      'Tornando indietro da un\'edizione o da una serie ritrovi la pagina nel punto in cui l\'avevi lasciata, invece di ripartire dall\'alto.',
      'Nella scheda di un volume la copertina ha di nuovo la sua misura e la finestra non si sposta più di lato.',
    ]]],
  },
  {
    version: '1.9.4', date: '2026-12-14', title: 'Copertine: grigie e a colori al posto giusto',
    groups: [['Correzioni', [
      'Nell\'elenco delle variant (e dei gruppi di volumi) le copertine che non hai sono in grigio, come nella griglia.',
      'Quando apri un volume la copertina grande è sempre a colori, anche se non ce l\'hai.',
    ]]],
  },
  {
    version: '1.9.3', date: '2026-12-14', title: 'Fascia «Letto» sulle copertine',
    groups: [['Lettura', [
      'I volumi letti hanno una piccola fascia rossa «LETTO» nell\'angolo in alto a sinistra della copertina, anche quelli che non hai.',
      'Le edizioni con la stessa lettura (blu, New Edition, edicola, variant dello stesso numero) mostrano la fascia sugli stessi volumi.',
    ]]],
  },
  {
    version: '1.9.2', date: '2026-12-14', title: 'Ultimo capitolo corretto',
    groups: [['Correzioni', [
      'L\'ultimo capitolo uscito preso da Wikipedia era sbagliato: contava come capitoli anche le note in fondo alla pagina (One Piece risultava al 1238). Ora le salta, e ogni serie si riaggiorna da sola appena la apri.',
    ]]],
  },
  {
    version: '1.9.1', date: '2026-12-14', title: 'Aggiornamento dell\'app',
    groups: [['Correzioni', [
      'Trascinando in giù l\'app controlla anche se c\'è una versione nuova e, se c\'è, si ricarica da sola: prima aggiornava solo i dati e restava la versione vecchia.',
      'Lo stesso controllo avviene quando torni all\'app dopo averla lasciata in background.',
    ]]],
  },
  {
    version: '1.9', date: '2026-12-14', title: 'Lettura separata dalla collezione',
    groups: [
      ['Lettura', [
        'Ogni serie ha un segnalibro: l\'ultimo capitolo che hai letto. Vale per tutte le edizioni e le variant, perché sono lo stesso fumetto.',
        'Nella pagina della serie il riquadro «Lettura»: «+1 capitolo» per l\'uscita settimanale, «Ho letto fino a…» per segnare un capitolo o un volume.',
        'L\'app sa quali capitoli contiene ogni volume (da Wikipedia): se hai letto i capitoli, il volume che li raccoglie risulta già letto appena esce.',
        'Ultimo capitolo uscito da MangaUpdates (e da MANGA Plus se colleghi la serie): ti dice quanti capitoli hai da leggere. «Leggi su MANGA Plus» apre la serie e segna +1.',
        'Spin-off, artbook, romanzi e volumi speciali tengono il loro «Letto» a mano. Le edizioni che raccolgono più volumi in uno (come Io sono One Piece) anche: si sceglie in «Modifica edizione».',
      ]],
      ['Collezione', [
        'Il pallino sotto la copertina resta: lo hai ma non l\'hai ancora letto. Nelle statistiche c\'è la sezione Lettura con gli arretrati di ogni serie.',
        'I volumi che avevi già segnato come letti sono stati portati nel segnalibro della serie.',
      ]],
    ],
  },
  {
    version: '1.8.1', date: '2026-12-14', title: 'Variant a copertina grande',
    groups: [['Variant e gruppi', [
      'Quando tocchi un volume con più variant (o un gruppo di volumi) le copertine si vedono grandi e a colori, due per riga, anche quelle che non hai.',
      'Sotto ogni copertina il pulsante «Segna come mio»; tieni premuta la copertina per vederla a tutto schermo, toccala per prezzo, data e wishlist.',
    ]]],
  },
  {
    version: '1.8', date: '2026-12-14', title: 'Serie caricate da AnimeClick',
    groups: [
      ['Nuova serie', [
        'Quando aggiungi una serie, l\'app la cerca da sola su AnimeClick e crea tutte le edizioni italiane: quella regolare con i volumi usciti, le altre edizioni (deluxe, new edition…), le variant e i volumi speciali come artbook, fanbook, anthology e romanzi.',
        'Compila anche autori, volumi e stato in Giappone, editore e stato in Italia, e scarica tutte le copertine.',
        'Se non la trova, ti chiede il link della scheda AnimeClick.',
      ]],
      ['Serie già in libreria', [
        'Nella pagina della serie c\'è «Carica da AnimeClick»: aggiunge solo quello che manca e collega le edizioni che hai già creato tu.',
      ]],
    ],
  },
  {
    version: '1.7.8', date: '2026-12-14', title: 'Finestre ferme',
    groups: [['Correzioni', ['Con una finestra aperta (Novità, un volume, impostazioni…) o una copertina ingrandita, la pagina sotto resta ferma: scorre solo la finestra.']]],
  },
  {
    version: '1.7.7', date: '2026-12-14', title: 'Più copie dello stesso volume',
    groups: [['Volume', [
      'Nuovo campo «Copie» in ogni versione che hai: se hai due copie dello stesso volume scrivi 2.',
      'Sotto la copertina compare «×3» quando di quel volume hai più copie (variant comprese); nelle statistiche e nell\'esportazione per Excel le copie contano tutte.',
    ]]],
  },
  {
    version: '1.7.6', date: '2026-12-14', title: 'Variant italiane',
    groups: [['One Piece', ['Variant: aggiunte, se mancavano, le Celebration Edition dei vol. 98, 99 e 100, la Variant Cover del 111 e la Limited Edition del 114.']]],
  },
  {
    version: '1.7.5', date: '2026-12-14', title: 'One Piece Gold',
    groups: [['One Piece', ['Variant: aggiunta la 20th Anniversary Limited Edition - Gold del vol. 1 (Lucca 2017), accanto alla Silver.']]],
  },
  {
    version: '1.7.4', date: '2026-12-13', title: 'Volumi speciali',
    groups: [['Correzioni', ['Se mancava, torna la sezione «Volumi speciali» di One Piece con Wanted!, Doors! 1–3 e il libro da colorare (solo quelli che non hai già in un\'altra sezione).']]],
  },
  {
    version: '1.7.3', date: '2026-12-13', title: 'Color Walk',
    groups: [['Modifiche', ['La sezione «Color Book» di One Piece ora si chiama «Color Walk», il vero titolo degli artbook.']]],
  },
  {
    version: '1.7.2', date: '2026-12-13', title: 'Copertine dei romanzi',
    groups: [
      ['Correzioni', [
        'Inseriti i codici italiani di tutti i romanzi di One Piece: premi «Copertine» in Romanzi.',
        'Gunjack e Rogue Town: editore corretto (Kappa Edizioni).',
      ]],
    ],
  },
  {
    version: '1.7.1', date: '2026-12-13', title: 'Copertine degli spin-off',
    groups: [
      ['Correzioni', [
        'Inseriti i codici italiani di One Piece Party, Chopperman, Episode A e Campus: premi «Copertine» e arrivano quelle giuste.',
        'Tolte le copertine sbagliate trovate prima (Party mostrava l\'edizione tedesca). Le tue foto restano.',
      ]],
    ],
  },
  {
    version: '1.7', date: '2026-12-13', title: 'Tutto One Piece',
    groups: [
      ['One Piece (in grigio, da segnare)', [
        'Color Book: One Piece Color Walk 1 e 2.',
        'Spin-off: One Piece Party 1–7, Chopperman 1–5, Chopperman alla riscossa, One Piece Episode A 1–2, One Piece Campus 1–6.',
        'Volumi speciali: One Piece Doors! 1–3 e il libro da colorare ufficiale.',
        'Nuova sezione Romanzi: L\'arma finale di Gunjack, Avventure a Rogue Town, Gold, Novel A 1–2, Novel Law, Stampede, Film Red, Novel Heroines 1.',
      ]],
    ],
  },
  {
    version: '1.6.4', date: '2026-12-13', title: 'One Piece Wanted!',
    groups: [
      ['One Piece', [
        'Aggiunto «One Piece Wanted!» (le storie brevi di Oda prima di One Piece) nei Volumi speciali, come non posseduto.',
      ]],
    ],
  },
  {
    version: '1.6.3', date: '2026-12-13', title: 'Fumetti dei film',
    groups: [
      ['One Piece', [
        'Aggiunti nella sezione «Film» gli Anime Comics di Strong World, Stampede e Red (2 volumi ciascuno), come non posseduti.',
        '«Copertine» cerca su AnimeClick anche i volumi speciali per titolo: le copertine dei film arrivano da lì.',
      ]],
    ],
  },
  {
    version: '1.6.2', date: '2026-12-13', title: 'Data Book',
    groups: [
      ['One Piece', [
        'Aggiunti ai Data Book gli altri usciti in Italia: Yellow - Grand Elements, Green - Secret Pieces e Blue Deep - Characters World.',
        'Premi «Copertine» nel Data Book: Green e Blue Deep prendono la copertina dalla loro pagina su AnimeClick.',
      ]],
    ],
  },
  {
    version: '1.6.1', date: '2026-12-13', title: 'One Piece 20th Anniversary Silver',
    groups: [
      ['One Piece', [
        'Aggiunta tra le variant del volume 1 la «20th Anniversary Limited Edition - Silver» (Star Comics, 2017), con il suo codice: premi «Copertine» nell\'edizione Variant per scaricare la copertina.',
      ]],
    ],
  },
  {
    version: '1.6', date: '2026-12-13', title: 'Volumi raggruppati',
    groups: [
      ['Edizioni speciali', [
        'Nelle edizioni a elenco (speciali, spin-off, film…) i volumi con lo stesso titolo e numeri diversi diventano una sola copertina con scritto quanti sono (es. «2 VOL»).',
        'Toccandola si apre la scheda con tutti i volumi del gruppo: da lì li apri o li segni come tuoi.',
        'In vista lista si vedono ancora tutti uno per uno.',
      ]],
    ],
  },
  {
    version: '1.5.3', date: '2026-12-13', title: 'Copertine Oscar Ink',
    groups: [
      ['Io sono One Piece', [
        'Inseriti i codici di tutti i volumi Oscar Ink e dei vol. 2 e 3 della prima edizione: con «Copertine» arriva la copertina giusta di ogni edizione.',
        'Tolte le copertine sbagliate dei vol. 2 e 3 Oscar Ink (erano della prima edizione).',
      ]],
    ],
  },
  {
    version: '1.5.2', date: '2026-12-13', title: 'Codice per volume',
    groups: [
      ['Copertine', [
        'Ogni volume può ricordare il suo codice a barre (ISBN), anche se non ce l\'hai ancora: «Copertine» e «Cerca copertina» lo usano per trovare la copertina giusta.',
        'Io sono One Piece – Oscar Ink: il volume 1 trova la copertina da solo.',
        'Quando scansioni un volume, il codice resta collegato a quel volume.',
      ]],
    ],
  },
  {
    version: '1.5.1', date: '2026-12-13', title: 'Io sono One Piece',
    groups: [
      ['One Piece', [
        '«Io sono One Piece» e «Io sono One Piece – Oscar Ink» ora sono due edizioni da 3 volumi ciascuna, non più due libri tra i volumi speciali.',
      ]],
      ['Copertine', [
        'Per i libri italiani la copertina si cerca anche su Libreria Universitaria a partire dal codice a barre: scansionando un volume arriva quasi sempre.',
      ]],
    ],
  },
  {
    version: '1.5', date: '2026-12-13', title: 'Foto delle copertine ritagliate',
    groups: [
      ['Copertine', [
        'Quando scatti una foto per una copertina, l\'app trova da sola i bordi del volume, raddrizza la prospettiva e ritaglia (come in Contabilità SenzaPalco).',
        'Puoi spostare i 4 angoli col dito, con la lente d\'ingrandimento; oppure usare la foto intera.',
        'Le copertine si salvano in alta risoluzione (fino a 1400 pixel) e si vedono nitide anche ingrandite.',
      ]],
    ],
  },
  {
    version: '1.4.3', date: '2026-12-13', title: 'Scansione delle variant',
    groups: [
      ['Scansiona', [
        'Se scansioni una variant (o un volume speciale) che è già nell\'elenco, l\'app ti fa scegliere quale è e ci collega il codice, invece di crearne un doppione.',
        'L\'app propone da sola la variant giusta in base al numero del volume.',
      ]],
    ],
  },
  {
    version: '1.4.2', date: '2026-12-13', title: 'Categoria degli elementi',
    groups: [
      ['Variant e speciali', [
        'Dentro ogni elemento (variant, volumi speciali, lingue) c\'è «Categoria»: lo sposti in un\'altra edizione della serie o in una nuova, con copertina e copie.',
        '«Non è una variant: togli» lo elimina dalle variant e l\'aggiornamento da AnimeClick non lo rimette.',
        'I volumi «Gold» non vengono più presi per variant.',
      ]],
    ],
  },
  {
    version: '1.4.1', date: '2026-12-13', title: 'Scanner migliorato',
    groups: [
      ['Scansiona', [
        'La fotocamera usa la risoluzione più alta e il lettore cerca solo i codici dei libri: legge meglio anche su iPhone.',
        'Nuovo pulsante «Scatta una foto del codice»: se il video non lo legge, una foto nitida funziona quasi sempre.',
      ]],
    ],
  },
  {
    version: '1.4', date: '2026-12-13', title: 'Variant e trascina per aggiornare',
    groups: [
      ['Variant', [
        'Nuovo tipo di edizione «Variant e limited»: contiene i volumi che hanno delle variant; toccando un volume vedi tutte le sue variant con la copertina.',
        '«Aggiorna da AnimeClick» trova da solo tutte le variant, limited e special uscite per la serie e scarica le copertine.',
        'Ogni variant si segna come tua (o nella wishlist) con un tocco, con prezzo, data e foto come i volumi normali.',
      ]],
      ['App', [
        'Trascina la pagina verso il basso per ricaricare i dati.',
      ]],
    ],
  },
  {
    version: '1.3', date: '2026-12-13', title: 'Grafica nuova',
    groups: [
      ['Aspetto', [
        'Grafica rifatta: contano le copertine. Le serie mostrano le loro copertine, le edizioni la loro miniatura, niente più strisce colorate.',
        'Nella griglia il numero del volume è sotto la copertina; il pallino rosso indica i volumi da leggere.',
        'Tieni premuto su una copertina per vederla grande, con serie, edizione e numero.',
        'Versione accanto al nome (toccala per le novità) e ingranaggio delle impostazioni in alto.',
        'Barra in basso con Libreria, Mancanti, Scansiona al centro, Statistiche e Wishlist.',
      ]],
    ],
  },
  {
    version: '1.2', date: '2026-12-13', title: 'Copertine da AnimeClick',
    groups: [
      ['Copertine', [
        '«Cerca copertine» ora le prende da AnimeClick, che ha quelle delle edizioni italiane (blu, New Edition, Gazzetta…); Google Books resta come riserva.',
        'La prima volta ti chiede quale edizione di AnimeClick corrisponde alla tua, poi non più.',
        'Se su AnimeClick risultano più volumi usciti, il totale dell\'edizione si aggiorna da solo.',
        'In «Modifica serie» c\'è il link AnimeClick: One Piece, Dandadan e Solo Leveling sono già collegate.',
      ]],
    ],
  },
  {
    version: '1.1', date: '2026-12-13', title: 'Copertine in un colpo',
    groups: [
      ['Copertine', [
        'Nuovo pulsante «Cerca copertine» in ogni edizione: cerca da solo la copertina di tutti i volumi che non ce l\'hanno.',
        'Tiene solo le copertine con stessa serie, stesso numero ed editore; per le altre usa «Cerca copertina» nel volume o scatta una foto.',
      ]],
    ],
  },
  {
    version: '1.0', date: '2026-12-13', title: 'Prima versione online',
    groups: [
      ['Libreria', [
        'Serie, edizioni (regolari, edicola, speciali, volume 1 nel mondo), volumi e versioni (variant, limited…).',
        'Griglia di copertine o lista; spunta rapida per segnare tanti volumi in fretta.',
        'Mancanti e wishlist, statistiche, backup ed esportazione per Excel.',
      ]],
      ['Novità', [
        'Scansiona il codice a barre sul retro: l\'app cerca titolo e copertina e ti fa scegliere dove metterlo.',
        'Copertine: «Cerca copertina» le trova da sola (Open Library e Google Books) oppure ne scatti una tu. In grigio se non ce l\'hai, a colori se ce l\'hai.',
        'Accesso con email e password: la collezione la vedi solo tu, su telefono e tablet.',
      ]],
    ],
  },
];

// ======================= utilità =======================
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = { get(k) { try { return localStorage.getItem('mm_' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('mm_' + k, v); } catch {} } };
const KEY = { opere: 'opere', edizioni: 'ed', copie: 'copie' };
const S = { opere: {}, ed: {}, copie: {}, cover: {} };
const UI = { find: false, tab: 'libreria', op: null, ed: null, q: '', lay: ls.get('lay') || 'grid', rap: false, sh: null, del: false, imp: null };
let IX = {}, camStop = null, loaded = false;
const APP_VERSION = CHANGELOG[0].version;
const TIPI = { regolare: 'Edizioni', edicola: 'Edicola', variant: 'Variant e limited', speciale: 'Speciali, spin-off e artbook', mondo: 'Volumi nel mondo' };
const TORD = ['regolare', 'edicola', 'variant', 'speciale', 'mondo'];
const slug = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const uid = (p) => slug(p).slice(0, 24) + '-' + Math.random().toString(36).slice(2, 7);
const cid = (e, n, v) => e + '_' + n + '_' + slug(v);
const hex = (c) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '#8a8a8a');
const inkOn = (c) => { c = hex(c); const r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16); return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#141414' : '#ffffff'; };
const eur = (n) => (+n || 0).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
const note = (t) => { $('#note').textContent = t || ''; if (t) { clearTimeout(note.t); note.t = setTimeout(() => { if ($('#note').textContent === t) $('#note').textContent = ''; }, 6000); } };
// anteprime dalla ricerca: solo da siti noti
const safeThumb = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)(books\.google\.com|googleusercontent\.com|covers\.openlibrary\.org|archive\.org|img2\.libreriauniversitaria\.it|images-na\.ssl-images-amazon\.com|m\.media-amazon\.com)$/.test(x.hostname) ? x.href : ''; } catch { return ''; } };

async function api(method, url, body) {
  const headers = { 'x-requested-with': 'mymanga' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  const res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), credentials: 'same-origin' });
  const data = (res.headers.get('content-type') || '').includes('json') ? await res.json() : null;
  if (res.status === 401 && data?.code === 'AUTH') { showAuth(false); throw new Error(data.error); }
  if (!res.ok) throw new Error(data?.error || 'Errore di rete, riprova');
  return data;
}

// ======================= dati =======================
const opsSorted = () => Object.values(S.opere).sort((a, b) => (a.ordine ?? 99) - (b.ordine ?? 99) || String(a.nome).localeCompare(String(b.nome)));
const eds = (op) => Object.values(S.ed).filter((e) => e.opera === op).sort((a, b) => TORD.indexOf(a.tipo) - TORD.indexOf(b.tipo) || (a.ordine ?? 99) - (b.ordine ?? 99) || String(a.nome).localeCompare(String(b.nome)));
const isItems = (e) => e.tipo === 'speciale' || e.tipo === 'mondo' || e.tipo === 'variant';
const isVar = (e) => e.tipo === 'variant';
const isWorld = (e) => e.tipo === 'mondo';
// edizioni a elenco raggruppate per numero di volume: variant e volumi nel mondo
const byVol = (e) => isVar(e) || isWorld(e);
const itemVol = (e, i) => (isWorld(e) ? Number(i.vol) || 1 : Number(i.vol) || 0);
// volumi contenuti in un libro: più di uno per le raccolte (3 in 1…) dei volumi nel mondo
const itemVols = (e, i) => { const a = itemVol(e, i), b = isWorld(e) ? Math.max(a, Math.min(a + 30, Number(i.volA) || a)) : a; return Array.from({ length: b - a + 1 }, (_, k) => a + k); };
const omniLabel = (e, i) => { const v = itemVols(e, i); return v.length > 1 ? `Vol. ${v[0]}–${v.at(-1)} · ${v.length} in 1` : ''; };
// paesi e bandiere (codice ISO → bandierina emoji)
const PAESI = { Italia: 'IT', Giappone: 'JP', 'Stati Uniti': 'US', 'Regno Unito': 'GB', Francia: 'FR', Spagna: 'ES', Germania: 'DE', Russia: 'RU', Cina: 'CN', Taiwan: 'TW', 'Hong Kong': 'HK', 'Corea del Sud': 'KR', Brasile: 'BR', Portogallo: 'PT', Messico: 'MX', Argentina: 'AR', Polonia: 'PL', 'Paesi Bassi': 'NL', Belgio: 'BE', Svizzera: 'CH', Austria: 'AT', Svezia: 'SE', Danimarca: 'DK', Norvegia: 'NO', Finlandia: 'FI', Turchia: 'TR', Grecia: 'GR', 'Repubblica Ceca': 'CZ', Slovacchia: 'SK', Ungheria: 'HU', Romania: 'RO', Bulgaria: 'BG', Croazia: 'HR', Serbia: 'RS', Slovenia: 'SI', Ucraina: 'UA', Lituania: 'LT', Lettonia: 'LV', Estonia: 'EE', Islanda: 'IS', Irlanda: 'IE', Canada: 'CA', Australia: 'AU', Thailandia: 'TH', Vietnam: 'VN', Indonesia: 'ID', Malesia: 'MY', Filippine: 'PH', Singapore: 'SG', India: 'IN', Israele: 'IL', Cile: 'CL', Colombia: 'CO', 'Perù': 'PE', Arabia: 'SA', Egitto: 'EG' };
const LINGUE = { giapponese: 'Giappone', inglese: 'Stati Uniti', francese: 'Francia', spagnolo: 'Spagna', tedesco: 'Germania', russo: 'Russia', cinese: 'Cina', coreano: 'Corea del Sud', portoghese: 'Brasile', polacco: 'Polonia', olandese: 'Paesi Bassi', svedese: 'Svezia', danese: 'Danimarca', norvegese: 'Norvegia', finlandese: 'Finlandia', turco: 'Turchia', greco: 'Grecia', ceco: 'Repubblica Ceca', slovacco: 'Slovacchia', ungherese: 'Ungheria', rumeno: 'Romania', bulgaro: 'Bulgaria', croato: 'Croazia', serbo: 'Serbia', sloveno: 'Slovenia', ucraino: 'Ucraina', lituano: 'Lituania', lettone: 'Lettonia', estone: 'Estonia', islandese: 'Islanda', thailandese: 'Thailandia', thai: 'Thailandia', vietnamita: 'Vietnam', indonesiano: 'Indonesia', malese: 'Malesia', italiano: 'Italia', catalano: 'Spagna', arabo: 'Arabia', ebraico: 'Israele', hindi: 'India' };
const paeseOf = (i) => i?.paese || LINGUE[nrm(String(i?.t || '').split(/[\s(]/)[0])] || '';
const flagOf = (paese) => { const k = Object.keys(PAESI).find((x) => nrm(x) === nrm(paese)); return k ? String.fromCodePoint(...[...PAESI[k]].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)) : ''; };
// ---------- lettura: un segnalibro per serie (read: { cap, vol }), capitoli per volume in capvol ----------
const SHARED = ['regolare', 'edicola', 'variant', 'mondo'];
// numero del volume della serie a cui corrisponde un volume di un'edizione (0 = lettura propria)
const volOf = (e, n) => { if (!SHARED.includes(e.tipo) || e.lett === false) return 0; if (byVol(e)) { const i = itemOf(e, n); return i ? itemVols(e, i).at(-1) : 0; } return n; };
function readPos(o) {
  const r = o?.read || {}, cv = o?.capvol || {};
  let vol = Math.max(0, +r.vol || 0);
  const cap = Math.max(0, +r.cap || 0);
  if (cap) for (const [v, x] of Object.entries(cv)) if (x[1] <= cap && +v > vol) vol = +v;
  // senza i capitoli dei volumi, un capitolo più basso del volume letto è un residuo e non conta
  if (cap && vol && cap < vol && !Object.keys(cv).length) return { cap: 0, vol };
  return { cap, vol };
}
// serie conclusa in Giappone e letta fino all'ultimo volume
const isConclusa = (o) => /complet|conclus|terminat|finit/i.test(o?.jpStato || '');
// percentuale di lettura di una serie: sui capitoli se li conosci, altrimenti sui volumi (null se non hai segnato niente)
function readPct(o) {
  if (readAll(o)) return 100;
  const p = readPos(o);
  if (!p.cap && !p.vol) return null;
  const cap = p.cap || o.capvol?.[p.vol]?.[1] || 0;
  const main = eds(o.id).filter((e) => e.tipo === 'regolare' || e.tipo === 'edicola');
  const tot = Math.max(+o.jp || 0, 0, ...main.map((e) => prog(e).tot));
  let r = cap && o.capUltimo ? cap / o.capUltimo : tot && p.vol ? p.vol / tot : cap && lastVolCap(o) ? cap / lastVolCap(o) : null;
  if (r == null) return null;
  if (cap && o.capUltimo && cap >= o.capUltimo) return 100;
  return Math.min(99, Math.max(0, Math.floor(r * 100)));
}
const readAll = (o) => { const t = +o?.jp || 0; return !!t && isConclusa(o) && readPos(o).vol >= t; };
function isRead(e, n) {
  const v = volOf(e, n);
  return v ? v <= readPos(S.opere[e.opera]).vol : at(e, n).some((c) => c.own && c.letto);
}
const lastVolCap = (o) => Math.max(0, ...Object.values(o?.capvol || {}).map((x) => x[1]));
function setRead(o, read) { return put('opere', o.id, { ...o, read: { cap: Math.max(0, Math.round(+read.cap || 0)) || null, vol: Math.max(0, Math.round(+read.vol || 0)) || null } }); }
function markVol(o, v, on) {
  const p = readPos(o), cv = o.capvol || {}, r = o.read || {};
  if (on) return setRead(o, { vol: Math.max(+r.vol || 0, v), cap: cv[v] ? Math.max(p.cap, cv[v][1]) : p.cap });
  return setRead(o, { vol: Math.min(+r.vol || 0, v - 1), cap: cv[v] ? Math.min(p.cap, cv[v][0] - 1) : cv[v - 1] ? Math.min(p.cap, cv[v - 1][1]) : p.cap });
}
// ultimo capitolo che puoi segnare: quello uscito (se lo conosco)
const capMax = (o) => +o.capUltimo || Infinity;
function capStep(o, d) {
  const p = readPos(o), base = p.cap || o.capvol?.[p.vol]?.[1] || 0;
  if (d > 0 && base + d > capMax(o)) { note(`Il capitolo ${base + d} non è ancora uscito: l'ultimo è il ${o.capUltimo}.`); return Promise.resolve(false); }
  return setRead(o, { vol: d < 0 ? Math.min(+o.read?.vol || 0, p.vol) : o.read?.vol, cap: Math.max(0, base + d) });
}
// serie note su MANGA Plus, se il collegamento non c'è ancora
const MP_KNOWN = { 'one piece': '100020' };
const mpUrl = (o) => { const id = /titles\/(\d+)/.exec(o?.mp || '')?.[1] || (/^\d+$/.test(o?.mp || '') ? o.mp : '') || (!o?.mpNo && MP_KNOWN[String(o?.nome || '').trim().toLowerCase()]) || ''; return id ? 'https://mangaplus.shueisha.co.jp/titles/' + id : ''; };
const canVar = (e) => isVar(e) || (e.tipo === 'speciale' && /variant|limited/i.test(e.nome || ''));
const nums = (e) => (isItems(e) ? (Array.isArray(e.items) ? e.items : []).map((i) => +i.n) : Array.from({ length: Math.max(0, Math.min(2000, +e.usciti || 0)) }, (_, i) => i + 1));
const itemOf = (e, n) => (isItems(e) ? (e.items || []).find((i) => +i.n === n) : null);
function index() { IX = {}; for (const c of Object.values(S.copie)) (IX[c.ed + '_' + c.n] ??= []).push(c); }
const at = (e, n) => IX[e.id + '_' + n] || [];
const has = (e, n) => at(e, n).some((c) => c.own);
const wants = (e, n) => !has(e, n) && at(e, n).some((c) => c.wish);
const prog = (e) => { const ns = nums(e); return { tot: ns.length, own: ns.filter((n) => has(e, n)).length }; };
const pct = (p) => (p.tot ? Math.round((p.own / p.tot) * 100) : 0);
const label = (e, n) => { const it = itemOf(e, n); return it ? (it.vol ? `Vol. ${it.vol} · ${it.t || 'Variant'}` : itTitle(it) || 'Senza titolo') : 'Vol. ' + n; };
const coverOf = (e, n) => { const c = S.cover[e.id + '_' + n]; return c ? `/api/cover/${encodeURIComponent(c.id)}?v=${encodeURIComponent(c.updated_at)}` : ''; };
const isbnOf = (e, n) => itemOf(e, n)?.isbn || e.isbns?.[n] || at(e, n).map((c) => c.isbn).find(Boolean) || '';

async function load() {
  const d = await api('GET', '/api/all');
  S.opere = Object.fromEntries(d.opere.map((x) => [x.id, x]));
  S.ed = Object.fromEntries(d.edizioni.map((x) => [x.id, x]));
  S.copie = Object.fromEntries(d.copie.map((x) => [x.id, x]));
  S.cover = Object.fromEntries(d.covers.map((x) => [x.id, x]));
  loaded = true;
}

const pend = {};
function put(col, id, data) {
  const d = { ...data }; delete d.id;
  S[KEY[col]][id] = { ...d, id }; render();
  const p = col + '/' + id;
  pend[p] = (pend[p] || Promise.resolve()).then(() => api('PUT', `/api/doc/${col}/${encodeURIComponent(id)}`, d))
    .catch((e) => { note('Salvataggio non riuscito: ' + e.message); refresh(); });
  return pend[p];
}
function del(col, id) {
  delete S[KEY[col]][id];
  if (col === 'edizioni') { for (const c of Object.values(S.copie)) if (c.ed === id) delete S.copie[c.id]; for (const c of Object.values(S.cover)) if (c.ed === id) delete S.cover[c.id]; }
  if (col === 'opere') for (const e of Object.values(S.ed)) if (e.opera === id) del('edizioni', e.id);
  render();
  const p = col + '/' + id;
  pend[p] = (pend[p] || Promise.resolve()).then(() => api('DELETE', `/api/doc/${col}/${encodeURIComponent(id)}`))
    .catch((e) => { note('Eliminazione non riuscita: ' + e.message); refresh(); });
  return pend[p];
}
// importi con la virgola, come si scrivono in Italia
const money = (v) => (v == null || v === '' || !isFinite(+v) ? '' : Number.isInteger(+v) ? String(+v) : (+v).toFixed(2).replace('.', ','));
const parseMoney = (t) => { const x = String(t || '').trim().replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); return x === '' || !isFinite(+x) ? null : Math.round(+x * 100) / 100; };
const qty = (c) => Math.max(1, Math.floor(+c.q || 1));
// prezzo di listino di una copia: quello scritto da te, altrimenti quello di AnimeClick (solo per la versione regolare)
const listOf = (c) => +c.listino || (c.v === 'Regolare' ? +S.ed[c.ed]?.listini?.[c.n] || 0 : 0);
// prezzi di copertina da AnimeClick per un'edizione collegata: salvati nell'edizione (listini: numero → prezzo)
const PRICES = {};
async function fetchPrices(e) {
  const o = S.opere[e?.opera];
  if (!e || !o?.animeclick || !(e.ac || (isItems(e) && (e.items || []).some((i) => i.acId)))) return;
  try {
    PRICES[o.id] ||= api('GET', `/api/ac/${encodeURIComponent(o.id)}/prices`).then((r) => r.rows);
    const rows = await PRICES[o.id], ls = {};
    if (isItems(e)) { for (const i of e.items || []) { const r = rows.find((x) => x.id === String(i.acId)); if (r) ls[i.n] = r.price; } }
    else for (const r of rows) if (r.prefix === e.ac && r.n && (!r.reprint || !ls[r.n])) ls[r.n] = r.price;
    const cur = S.ed[e.id];
    if (Object.keys(ls).length && JSON.stringify(ls) !== JSON.stringify(cur.listini || {})) put('edizioni', e.id, { ...cur, listini: ls });
  } catch { delete PRICES[o.id]; }
}
function setCopy(e, n, v, patch) {
  const id = cid(e.id, n, v);
  const base = S.copie[id] || { ed: e.id, opera: e.opera, n, v, own: false, wish: false };
  const d = { ...base, ...patch };
  delete d.foto;
  if (patch.own) d.wish = false;
  const empty = !d.own && !d.wish && !d.prezzo && !d.listino && !d.valore && !d.data && !d.isbn && !d.note && !d.letto;
  return empty ? (S.copie[id] ? del('copie', id) : Promise.resolve()) : put('copie', id, d);
}
async function refresh() {
  try { await load(); if ($('#sheet').hidden) render(true); } catch {}
}

// ======================= viste =======================
const ICON = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" style="width:18px;height:18px"><path d="M9 5l7 7-7 7"/></svg>',
  grid: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>',
  list: '<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
};
// copertina: immagine se c'è, altrimenti un segnaposto sobrio con serie e numero
function coverHtml(e, n, badge = '', read = false) {
  const u = coverOf(e, n), it = itemOf(e, n), o = S.opere[e.opera] || {};
  return `<span class="cover">${u ? `<img src="${esc(u)}" alt="" loading="lazy" draggable="false">` : `<span class="ph"><small>${esc(it?.vol ? it.t || 'Variant' : o.nome || '')}</small><b class="${it && !it.vol ? 't' : ''}">${esc(it ? it.vol ?? itTitle(it) : n)}</b></span>`}${badge ? `<span class="badge">${esc(badge)}</span>` : ''}${read ? '<span class="rd" aria-hidden="true">LETTO</span>' : ''}</span>`;
}
const blankCover = (title) => `<span class="cover"><span class="ph"><small>${esc(title)}</small><b></b></span></span>`;
// il volume più rappresentativo di un'edizione: l'ultimo che hai con copertina, poi qualsiasi copertina
function bestN(e) {
  const ns = nums(e);
  const pick = [...ns].reverse();
  return pick.find((n) => has(e, n) && coverOf(e, n)) || ns.find((n) => coverOf(e, n)) || pick.find((n) => has(e, n)) || ns[0];
}
function seriesCovers(o, k = 3) {
  const out = [];
  for (const e of eds(o.id)) {
    const ns = nums(e).filter((n) => coverOf(e, n));
    const owned = ns.filter((n) => has(e, n)).reverse();
    for (const n of owned.length ? owned : ns) { out.push([e, n]); break; }
    if (out.length >= k) break;
  }
  if (out.length < k) for (const e of eds(o.id)) for (const n of nums(e).filter((n) => coverOf(e, n) && has(e, n)).reverse()) {
    if (out.length >= k) break;
    if (!out.some(([x, m]) => x.id === e.id && m === n)) out.push([e, n]);
  }
  return out;
}
// conteggio di una serie: tutti i volumi di tutte le edizioni (variant, speciali e volumi nel mondo compresi)
// per il totale «volumi» delle statistiche: senza variant e volumi nel mondo, come prima
const progSum = (o) => { let own = 0; for (const e of eds(o.id)) if (e.tipo !== 'mondo' && !isVar(e)) own += prog(e).own; return own; };
const progOp = (o) => { let own = 0, tot = 0; for (const e of eds(o.id)) { const p = prog(e); own += p.own; tot += p.tot; } return { own, tot }; };
const progHtml = (p) => `<span class="prog${p.tot && p.own >= p.tot ? ' full' : ''}"><span class="bar"><i style="width:${pct(p)}%"></i></span><span class="pn"><b>${p.own}</b>/${p.tot}</span></span>`;

// Ridisegna un riquadro riusando le copertine già caricate: ricreandole da zero lampeggiavano a ogni aggiornamento
const POOL = new Map(); // immagine (html) → elementi già caricati
const POOL_SEL = 'img[src^="/api/cover/"],.glow,.bgi';
function paint(box, html) {
  for (const el of box.querySelectorAll(POOL_SEL)) {
    if (el.tagName === 'IMG' && !(el.complete && el.naturalWidth)) continue;
    const k = el.outerHTML, l = POOL.get(k) || [];
    if (!l.includes(el)) l.push(el);
    POOL.delete(k); POOL.set(k, l); // le più recenti in fondo
  }
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  for (const el of tmp.querySelectorAll(POOL_SEL)) {
    const k = el.outerHTML, l = POOL.get(k);
    const i = l ? l.findIndex((x) => !x.isConnected || box.contains(x)) : -1;
    if (i < 0) continue;
    el.replaceWith(l[i]); l.splice(i, 1);
    if (!l.length) POOL.delete(k);
  }
  box.replaceChildren(...tmp.childNodes);
  for (const k of POOL.keys()) { if (POOL.size <= 300) break; POOL.delete(k); }
}
let lastHtml = '', lastEl = null;
// quiet: aggiornamento in sottofondo, se non è cambiato niente la pagina non si tocca
function render(quiet) {
  if (!loaded) return;
  index();
  $('#search').hidden = !(UI.tab === 'libreria' && !UI.op && UI.find);
  $('#findBtn').hidden = !(UI.tab === 'libreria' && !UI.op);
  $('#findBtn').setAttribute('aria-pressed', UI.find ? 'true' : 'false');
  const html = UI.tab === 'mancanti' ? vMiss() : UI.tab === 'statistiche' ? vStat() : UI.tab === 'wishlist' ? vWish() : UI.tab === 'impostazioni' ? vSet()
    : UI.ed && S.ed[UI.ed] ? vEd() : UI.op && S.opere[UI.op] ? vOp() : vHome();
  if (!(quiet === true && html === lastHtml && lastEl && lastEl === $('#view').firstElementChild)) { paint($('#view'), html); lastHtml = html; lastEl = $('#view').firstElementChild; }
  for (const a of document.querySelectorAll('nav a')) a.setAttribute('aria-current', a.getAttribute('href') === '#' + UI.tab ? 'page' : 'false');
}

// animazioni della libreria solo la prima volta che si apre, non a ogni aggiornamento
let homeAnim = true;
const SICON = {
  vol: '<svg viewBox="0 0 24 24"><path d="M4 4.5h4v15H4zM10 4.5h4v15h-4zM16.2 5.6l3.4.9-3.6 13.3-3.4-.9"/></svg>',
  ser: '<svg viewBox="0 0 24 24"><path d="M12 3.5 3.5 8 12 12.5 20.5 8z"/><path d="M3.5 12 12 16.5 20.5 12M3.5 16 12 20.5 20.5 16"/></svg>',
  read: '<svg viewBox="0 0 24 24"><path d="M3.5 5.5h6a2.5 2.5 0 0 1 2.5 2.5v11.5a2 2 0 0 0-2-2H3.5zM20.5 5.5h-6A2.5 2.5 0 0 0 12 8v11.5a2 2 0 0 1 2-2h6.5z"/></svg>',
};
function countUp(root) {
  for (const b of root.querySelectorAll('[data-count]')) {
    const to = +b.dataset.count, t0 = performance.now(), d = 900;
    if (!to || matchMedia('(prefers-reduced-motion: reduce)').matches) continue;
    const step = (t) => { const k = Math.min(1, (t - t0) / d); b.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    b.textContent = '0'; requestAnimationFrame(step);
  }
}
function vHome() {
  let tot = 0, ur = 0;
  for (const e of Object.values(S.ed)) for (const n of nums(e)) if (has(e, n)) { tot++; if (!isRead(e, n)) ur++; }
  const q = UI.q.trim().toLowerCase();
  const ops = opsSorted().filter((o) => !q || (o.nome + ' ' + (o.autore || '')).toLowerCase().includes(q));
  const card = (o) => {
    const cs = seriesCovers(o), p = progOp(o), ne = eds(o.id).length, rp = readPct(o), bg = cs.length ? coverOf(...cs[0]) : '';
    return `<button class="sc" data-a="op" data-id="${esc(o.id)}">${bg ? `<span class="glow" style="background-image:url('${esc(bg)}')"></span>` : ''}<span class="fan">${cs.length ? cs.map(([e, n]) => coverHtml(e, n)).join('') : blankCover(o.nome)}${rp == null ? '' : `<span class="rpct${rp >= 100 ? ' ok' : ''}">${rp >= 100 ? ICON.check + 'Letto tutto' : 'Letto ' + rp + '%'}</span>`}</span><span class="sci"><span><h3>${esc(o.nome)}</h3><span class="mut">${ne} ${ne === 1 ? 'edizione' : 'edizioni'}${o.autore ? ' · ' + esc(o.autore) : ''}</span></span>${progHtml(p)}</span></button>`;
  };
  const anim = homeAnim ? ' anim' : '';
  if (homeAnim) { homeAnim = false; setTimeout(() => countUp(document.querySelector('.stats') || document), 0); }
  const st = (k, n, l) => `<div class="st st-${k}"><i>${SICON[k]}</i><span><b data-count="${n}">${n}</b>${l}</span></div>`;
  return `<div class="stats${anim}">${st('vol', tot, 'volumi')}${st('ser', Object.keys(S.opere).length, 'serie')}${st('read', ur, 'da leggere')}</div>
  <section class="wrap">${ops.length ? `<div class="ops lib-ventaglio${anim}">${ops.map(card).join('')}</div>` : `<p class="empty">${q ? 'Nessuna serie trovata.' : 'Nessuna serie ancora: aggiungi la prima.'}</p>${q ? `<button class="btn pri" data-a="acfind" data-q="${esc(UI.q.trim())}" style="width:100%;margin-bottom:12px">Cerca «${esc(UI.q.trim())}» su AnimeClick</button>` : ''}`}<button class="add" data-a="acfind">+ Aggiungi da AnimeClick</button><button class="add" data-a="new-op">+ Nuova serie a mano</button></section>`;
}

// punto della pagina di ogni vista (libreria, serie, edizione), per ritrovarlo tornando indietro
const SCROLL = {};
const viewKey = () => UI.tab + ':' + (UI.ed || '') + ':' + (UI.op || '');
function saveScroll() { SCROLL[viewKey()] = lockY ?? scrollY; }
function restoreScroll() { const y = SCROLL[viewKey()] || 0; scrollTo(0, y); requestAnimationFrame(() => scrollTo(0, y)); }
// date dei capitoli: "lun 8 dic" e "tra 3 giorni" / "6 giorni fa"
function relDay(iso) {
  const d = new Date(iso), a = new Date(); a.setHours(0, 0, 0, 0);
  const b = new Date(d); b.setHours(0, 0, 0, 0);
  const k = Math.round((b - a) / 864e5);
  return k === 0 ? 'oggi' : k === 1 ? 'domani' : k === -1 ? 'ieri' : k > 1 ? `tra ${k} giorni` : `${-k} giorni fa`;
}
const dayFmt = (iso, time) => new Date(iso).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', ...(time ? { hour: '2-digit', minute: '2-digit' } : {}) });
const BOOK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/></svg>';
// doppioni lasciati da un caricamento da AnimeClick
const REP = {};
async function checkRepair(id) {
  if (!S.opere[id]?.animeclick) return;
  try { REP[id] = await api('GET', `/api/ac/${encodeURIComponent(id)}/repair`); if (UI.op === id && !UI.ed) render(); } catch {}
}
function repBanner(o) {
  const r = REP[o.id];
  if (!r) return '';
  const n = r.items.length + r.editions.filter((e) => e.doppia).length;
  if (!n) return '';
  return `<button class="repb" data-a="repair"><b>Ci sono ${n} doppioni lasciati da AnimeClick</b><span>Volumi rimessi in sezioni dove li avevi tolti o edizioni ripetute. Controlla e togli quelli che vuoi.</span>${ICON.chev}</button>`;
}
function drawRepair(o) {
  const r = REP[o.id];
  if (!r) return;
  UI.sh = { k: 'repair', op: o.id };
  const its = r.items.map((i) => `<label class="lr"><input type="checkbox" name="rpi" value="${esc(i.ed + '_' + i.n)}" checked><span class="lt"><b>${esc(i.t)}</b><span class="mut">in «${esc(i.edNome)}» · ce l'hai già in ${esc(i.uguale)}</span></span></label>`).join('');
  const eds2 = r.editions.map((e) => `<label class="lr"><input type="checkbox" name="rpe" value="${esc(e.id)}" ${e.doppia ? 'checked' : ''}><span class="lt"><b>${esc(e.nome)}</b><span class="mut">edizione creata da AnimeClick · ${e.usciti} volumi${e.doppia ? ` · ${e.doppi} li hai già in altre sezioni` : ' · nuova'}</span></span></label>`).join('');
  openSheet('Ripara ' + o.nome, `${its ? `<h3 class="sec" style="margin-top:0">Volumi rimessi in doppio</h3><div class="list">${its}</div>` : ''}${eds2 ? `<h3 class="sec">Edizioni create da AnimeClick</h3><div class="list">${eds2}</div>` : ''}<p class="small">Toglie solo quello che è spuntato. Su questi volumi non avevi segnato niente (posseduto, wishlist, prezzi); quelli tolti AnimeClick non li riproporrà.</p><p><button class="btn pri" data-a="repgo">Togli quelli spuntati</button></p>`);
}
// link per leggere un capitolo: inglese su MANGA Plus (il capitolo se ne conosco il codice), italiano dal link della serie ({cap} = numero)
const IT_DEFAULT = { 'one piece': 'https://onepiecepower.net/manga8/onepiece/volumi/reader/{cap}' };
const IT_OLD = 'https://onepiecepower.forumfree.it/?t=81242221';
const itLinkOf = (o) => (o.itLink != null && o.itLink !== IT_OLD ? o.itLink : IT_DEFAULT[String(o.nome || '').trim().toLowerCase()] || '');
function readLinks(o, n) {
  const mpId = o.mpCap?.[n], mp = mpUrl(o), it = itLinkOf(o).trim();
  const en = mpId ? 'https://mangaplus.shueisha.co.jp/viewer/' + mpId : mp;
  let itU = '';
  // {cap} = numero del capitolo (almeno 3 cifre, come 001)
  try { const u = new URL(it.replaceAll('{cap}', n ? String(n).padStart(3, '0') : '')); if (/^https?:$/.test(u.protocol)) itU = u.href; } catch {}
  const site = itU ? (/onepiecepower/.test(itU) ? 'One Piece Power' : new URL(itU).hostname.replace(/^www\./, '')) : '';
  return { en, enDirect: !!mpId, it: itU, site };
}
let rcSeen = '';
function readCard(o) {
  if (!eds(o.id).some((e) => SHARED.includes(e.tipo) && e.lett !== false) && !o.capvol && !o.read) return '';
  const p = readPos(o), cv = o.capvol || {}, last = lastVolCap(o), nv = Object.keys(cv).length, fin = readAll(o);
  const at = p.cap || cv[p.vol]?.[1] || 0, due = o.capUltimo ? o.capUltimo - at : null;
  let sub = '';
  if (p.cap && nv) {
    const inV = Object.entries(cv).find(([, x]) => p.cap >= x[0] && p.cap < x[1]);
    if (inV) sub = `A metà del volume ${inV[0]} · cap. ${inV[1][0]}–${inV[1][1]}`;
    else if (p.cap > last) sub = `Volume ${Math.max(...Object.keys(cv).map(Number))} letto · ${p.cap - last} ${p.cap - last === 1 ? 'capitolo' : 'capitoli'} oltre`;
    else if (p.vol) sub = `Letto fino al volume ${p.vol}`;
  } else if (p.vol) sub = `Letto fino al volume ${p.vol}`;
  if (fin) sub = `Hai letto tutti i ${o.jp} volumi`;
  const main = fin ? `<span class="rc-k">Serie conclusa</span><b class="rc-big">${o.jp}/${o.jp}</b>` : p.cap ? `<span class="rc-k">Sei al capitolo</span><b class="rc-big">${p.cap}${o.capUltimo ? `<small>/${o.capUltimo}</small>` : ''}</b>` : p.vol ? `<span class="rc-k">Sei al volume</span><b class="rc-big">${p.vol}</b>` : `<b class="rc-start">Da dove inizi?</b><span class="rc-s">Segna l'ultimo capitolo o volume che hai letto.</span>`;
  // anello: quanto hai letto dei capitoli usciti (o dei volumi), con al centro i capitoli da leggere
  const pr = fin ? 1 : o.capUltimo && at ? Math.min(1, at / o.capUltimo) : null;
  const anim = rcSeen !== o.id ? ' anim' : ''; rcSeen = o.id;
  const ok = fin || (due != null && at && due <= 0);
  const center = ok ? `${ICON.check}<span>${fin ? 'letto tutto' : 'in pari'}</span>` : due > 0 && at ? `<b>${due}</b><span>da leggere</span>` : '';
  const ring = pr == null || !center ? '' : `<div class="rc-ring${ok ? ' ok' : ''}${anim}" style="--p:${(pr * 100).toFixed(2)}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="tr" cx="50" cy="50" r="44"/><circle class="fg" cx="50" cy="50" r="44" pathLength="100"/></svg><div>${center}</div></div>`;
  // il prossimo capitolo da leggere, con i link per aprirlo
  const nx = !fin && due > 0 && at ? at + 1 : 0;
  const L = readLinks(o, nx || o.capUltimo || at);
  let go = '';
  if (!fin && (nx || o.capUltimo || at)) {
    const add = (k, flag, lang) => `<button class="rc-go add" data-a="linkask" data-k="${k}"><span class="rc-fl" aria-hidden="true">${flag}</span><span><b>${lang}</b><small>+ aggiungi link</small></span></button>`;
    const btn = (u, flag, lang, site, direct) => `<a class="rc-go" href="${esc(u)}" target="_blank" rel="noopener"${nx && direct ? ` data-a="mpread" data-n="${nx}"` : ''}><span class="rc-fl" aria-hidden="true">${flag}</span><span><b>${lang}</b><small>${esc(site)}</small></span></a>`;
    go = `<div class="rc-read"><div class="rc-rh"><span class="rc-k">${nx ? 'Da leggere' : 'Ultimo uscito'}</span><b>Capitolo ${nx || o.capUltimo || at}</b>${o.capData && (!nx || nx === o.capUltimo) ? `<span class="rc-rel">uscito ${relDay(o.capData).toLowerCase()}</span>` : ''}</div><div class="rc-gos">${L.en ? btn(L.en, '🇬🇧', 'Inglese', L.enDirect ? 'MANGA Plus' : 'MANGA Plus · serie', L.enDirect) : add('en', '🇬🇧', 'Inglese')}${L.it ? btn(L.it, '🇮🇹', 'Italiano', L.site, true) : add('it', '🇮🇹', 'Italiano')}</div></div>`;
  }
  const cells = [];
  if (o.capUltimo && nx && nx !== o.capUltimo) cells.push(`<div class="rc-cell"><span class="rc-k">Ultimo uscito</span><b>Cap. ${o.capUltimo}</b>${o.capData ? `<span class="rc-rel">${relDay(o.capData)}</span>` : `<span>${esc(o.capFonte || '')}</span>`}</div>`);
  else if (o.capUltimo && !go) cells.push(`<div class="rc-cell"><span class="rc-k">Ultimo uscito</span><b>Cap. ${o.capUltimo}</b>${o.capData ? `<span class="rc-rel">${relDay(o.capData)}</span>` : `<span>${esc(o.capFonte || '')}</span>`}</div>`);
  if (o.capNext && !fin) cells.push(`<div class="rc-cell nx"><span class="rc-k">Prossimo</span><b>Cap. ${(o.capUltimo || 0) + 1}</b><span class="rc-rel">${relDay(o.capNext)}</span><span>${esc(dayFmt(o.capNext, true))}</span></div>`);
  const src = [nv ? 'Wikipedia' : '', o.capFonte && o.capFonte !== 'Wikipedia' ? o.capFonte : ''].filter(Boolean).join(' · ');
  return `<section class="rc${anim}">
  <div class="rc-h"><span class="rc-t">${BOOK}Lettura</span>${src ? `<span class="rc-src">${esc(src)}</span>` : ''}</div>
  <div class="rc-m"><div class="rc-n">${main}${sub ? `<span class="rc-s">${esc(sub)}</span>` : ''}</div>${ring}</div>
  ${go}
  ${cells.length ? `<div class="rc-tl${cells.length === 1 ? ' one' : ''}">${cells.join('')}</div>` : ''}
  ${nv || fin ? '' : '<p class="rc-note">Capitoli dei volumi non trovati: indica la pagina Wikipedia in «Ho letto fino a…».</p>'}
  ${fin ? '' : ok && !fin ? `<div class="rc-a"><p class="rc-wait">${ICON.check}<span>${o.capNext ? 'Sei in pari' : `Sei in pari: il ${(o.capUltimo || 0) + 1} non è ancora uscito`}</span></p>${p.cap ? '<button class="btn rc-m1" data-a="capm1" aria-label="Un capitolo in meno">−1</button>' : ''}</div>` : `<div class="rc-a"><button class="btn pri" data-a="cap1">${at ? `${ICON.check}Letto il ${nx || at + 1}` : '+1 capitolo'}</button>${p.cap ? '<button class="btn rc-m1" data-a="capm1" aria-label="Un capitolo in meno">−1</button>' : ''}</div>`}
  <button class="rc-l" data-a="readset">Ho letto fino a…<span>${ICON.chev}</span></button>
</section>`;
}
// dal link di un capitolo (…/reader/150) al modello con il numero del capitolo (…/reader/{cap})
function capTemplate(u) {
  u = String(u || '').trim();
  if (!/^https?:\/\//i.test(u) || u.includes('{cap}')) return u;
  const m = /^(https?:\/\/[^?#]*\/(?:[^/?#]*[-_.])?)(\d+)([^/?#\d]*\/?)([?#].*)?$/i.exec(u);
  return m && m[1].replace(/^https?:\/\/[^/]+/, '').length > 1 ? m[1] + '{cap}' + m[3] + (m[4] || '') : u;
}
function linkForm(o, k) {
  UI.sh = { k: 'link', op: o.id, lk: k };
  const it = k === 'it';
  openSheet((it ? '🇮🇹 Leggi in italiano · ' : '🇬🇧 Leggi in inglese · ') + o.nome, `<form class="fm" id="fLink">
  ${it ? `<p class="small">Apri <b>${esc(o.nome)}</b> su One Piece Power (o sul sito che usi), entra in un capitolo qualsiasi e copia il link qui: l'app cambierà solo il numero del capitolo.</p>
  <p><a class="btn" href="https://onepiecepower.net/manga8/lista-manga3" target="_blank" rel="noopener">Cerca la serie su One Piece Power</a></p>
  <label>Link di un capitolo<input name="u" inputmode="url" autocomplete="off" placeholder="https://onepiecepower.net/manga8/…/150" value="${esc(itLinkOf(o))}"></label>`
  : `<p class="small">Cerca <b>${esc(o.nome)}</b> su MANGA Plus e copia qui il link della serie (…/titles/numero): l'app troverà da sola i capitoli.</p>
  <p><a class="btn" href="https://mangaplus.shueisha.co.jp/manga_list/all" target="_blank" rel="noopener">Cerca su MANGA Plus</a></p>
  <label>Link della serie su MANGA Plus<input name="u" inputmode="url" autocomplete="off" placeholder="https://mangaplus.shueisha.co.jp/titles/…" value="${esc(o.mp || '')}"></label>`}
  <button class="btn pri">Salva</button></form>`);
}
function readForm(o) {
  const p = readPos(o), cv = o.capvol || {};
  UI.sh = { k: 'read', op: o.id };
  const tab = Object.entries(cv).sort((a, b) => a[0] - b[0]).map(([v, x]) => `<span>Vol. ${v}: ${x[0]}–${x[1]}</span>`).join('');
  openSheet('Lettura · ' + o.nome, `<form class="fm" id="fRead"><div class="two"><label>Ultimo capitolo letto<input name="cap" type="number" inputmode="numeric" min="0" value="${p.cap || ''}"></label><label>Oppure ultimo volume letto<input name="vol" type="number" inputmode="numeric" min="0" value="${p.vol || ''}"></label></div>
  <p class="small">Se scrivi il capitolo, i volumi che lo contengono risultano letti da soli.</p>
  <label>MANGA Plus (link della serie, facoltativo)<input name="mp" inputmode="url" autocomplete="off" value="${esc(o.mp || '')}" placeholder="https://mangaplus.shueisha.co.jp/titles/…"></label>
  <label>Link per leggere in italiano (facoltativo)<input name="it" inputmode="url" autocomplete="off" value="${esc(itLinkOf(o))}" placeholder="https://…  ({cap} = numero del capitolo)"></label>
  <label>Pagina Wikipedia dei capitoli (facoltativa)<input name="wiki" autocomplete="off" value="${esc(o.wiki || '')}" placeholder="${esc((o.wikiPag || [])[0] || 'List of … chapters')}"></label>
  <button class="btn pri">Salva</button></form>
  <p><button class="btn" data-a="rsync">Aggiorna capitoli ora</button></p>
  ${tab ? `<details class="cvt"><summary>Capitoli di ogni volume (${Object.keys(cv).length})</summary><div>${tab}</div></details>` : ''}
  ${o.mpStato ? `<p class="small">MANGA Plus: ${o.mpStato === 'ok' ? 'risponde, i pulsanti aprono il capitolo' : 'non legge i capitoli (' + esc(o.mpStato) + '): il pulsante apre la pagina della serie'}.</p>` : ''}
  <p class="small">Fonti: ${(o.wikiPag || []).length ? 'Wikipedia (' + o.wikiPag.map(esc).join(', ') + ')' : 'Wikipedia: nessuna pagina trovata'} · ultimo capitolo da ${o.capFonte ? esc(o.capFonte) : '—'}${o.capAgg ? ' · aggiornato ' + esc(o.capAgg) : ''}.</p>`);
}
// capitoli per volume e ultimo capitolo uscito: dal server, al massimo una volta ogni 12 ore se non lo chiedi tu
// uguale a CAP_VER del server: se è cambiato, le serie si riaggiornano subito
const CAP_VER = 5;
async function syncRead(id, extra, loud) {
  const o = S.opere[id];
  if (!o) return;
  if (!loud && !extra && o.capVer === CAP_VER && o.capAgg && Date.now() - Date.parse(o.capAgg.replace(' ', 'T') + 'Z') < 12 * 3600e3) return;
  try {
    await (pend['opere/' + id] || Promise.resolve());
    const r = await api('POST', `/api/read/${encodeURIComponent(id)}/sync`, extra || {});
    S.opere[id] = { ...r.opera, read: S.opere[id]?.read ?? r.opera.read };
    render();
    if (UI.sh?.k === 'read' && UI.sh.op === id) readForm(S.opere[id]);
    if (loud) note(r.volumi ? `Capitoli di ${r.volumi} volumi${r.ultimo ? ` · ultimo uscito: cap. ${r.ultimo.n} (${r.ultimo.f})` : ''}.` : `Non ho trovato i capitoli dei volumi${r.ultimo ? `; ultimo uscito: cap. ${r.ultimo.n}` : ''}.`);
  } catch (err) { if (loud) note(err.message); }
}
// prima versione della lettura: i volumi già segnati come letti diventano il segnalibro della serie
function migrateRead() {
  for (const o of Object.values(S.opere)) {
    if (o.read) continue;
    let v = 0;
    for (const c of Object.values(S.copie)) { const e = S.ed[c.ed]; if (c.own && c.letto && e && e.opera === o.id) v = Math.max(v, volOf(e, c.n)); }
    if (v) setRead(o, { vol: v });
  }
}
function vOp() {
  const o = S.opere[UI.op], es = eds(o.id), cs = seriesCovers(o, 1);
  const bg = cs.length ? coverOf(cs[0][0], cs[0][1]) : '';
  let h = `<section class="hero">${bg ? `<div class="bgi" style="background-image:url('${esc(bg)}')"></div>` : ''}<div class="wrap"><button class="back" data-a="back">${ICON.back}Libreria</button>
  <div class="hgrid">${cs.length ? coverHtml(cs[0][0], cs[0][1]) : blankCover(o.nome)}<div><h2>${esc(o.nome)}</h2><p>${esc(o.autore || '')}</p>${o.jp ? `<p>In Giappone ${esc(o.jp)} volumi${o.jpStato ? ' · ' + esc(o.jpStato) : ''}</p>` : ''}</div></div>
  ${o.note ? `<p class="small" style="margin-top:12px">${esc(o.note)}</p>` : ''}${repBanner(o)}${readCard(o)}<div class="acts">${es.length ? '' : '<button class="btn pri" data-a="acimport">Carica da AnimeClick</button>'}<button class="btn${es.length ? ' pri' : ''}" data-a="new-ed">+ Edizione</button>${es.length ? '<button class="btn" data-a="acimport">Carica da AnimeClick</button>' : ''}<button class="btn" data-a="edit-op">Modifica serie</button>${o.annulla && Date.now() - Date.parse(o.annulla) < 14 * 864e5 ? `<button class="btn" data-a="acundo">${UI.undoAsk ? 'Tocca di nuovo per annullare' : 'Annulla ultimo caricamento'}</button>` : ''}</div></div></section><div class="wrap">`;
  for (const t of TORD) {
    const g = es.filter((e) => e.tipo === t);
    if (g.length) h += `<h3 class="sec">${TIPI[t]}</h3><div class="eds">${g.map(edRow).join('')}</div>`;
  }
  if (!es.length) h += '<p class="empty">Nessuna edizione ancora: «Carica da AnimeClick» le trova tutte da sola, oppure aggiungile a mano con «+ Edizione».</p>';
  return h + '</div>';
}
// tre copertine a ventaglio: prima quelle che hai (le più recenti), poi quelle che mancano
function edFan(e) {
  const ns = nums(e), withCv = (n) => !!coverOf(e, n);
  const mine = ns.filter((n) => has(e, n) && withCv(n)).reverse();
  const miss = ns.filter((n) => !has(e, n) && withCv(n));
  const pick = [...mine, ...miss].slice(0, 3);
  if (!pick.length) { const n = bestN(e); return `<span class="efan one"><span class="${n && has(e, n) ? '' : 'off'}">${n ? coverHtml(e, n) : blankCover('')}</span></span>`; }
  return `<span class="efan${pick.length === 1 ? ' one' : ''}">${pick.map((n) => `<span class="${has(e, n) ? '' : 'off'}">${coverHtml(e, n)}</span>`).join('')}</span>`;
}
function edRow(e) {
  const p = prog(e), done = p.tot > 0 && p.own >= p.tot;
  const meta = [e.editore, e.lingua && e.lingua !== 'Italiano' ? e.lingua : ''].filter(Boolean).join(' · ');
  return `<button class="er2" data-a="ed" data-id="${esc(e.id)}">${edFan(e)}<span class="tx"><b>${esc(e.nome)}</b><span class="small">${esc(meta)}${e.verifica ? ' · <em>da verificare</em>' : ''}</span><span class="bar"><i style="width:${pct(p)}%"></i></span></span><span class="cnt${done ? ' ok' : p.own ? '' : ' zero'}">${done ? ICON.check : ''}${p.own}/${p.tot}</span></button>`;
}

function vEd() {
  const e = S.ed[UI.ed], o = S.opere[e.opera] || { nome: 'Serie' }, p = prog(e), it = isItems(e);
  const unit = e.tipo === 'mondo' ? 'libri' : isVar(e) ? 'variant' : it ? 'volumi' : 'usciti';
  const ns = nums(e);
  let h = `<div class="wrap"><button class="back" data-a="back">${ICON.back}${esc(o.nome)}</button>
  <div class="ehead"><h2>${esc(e.nome)}</h2><p>${esc([e.editore, e.lingua, e.stato].filter(Boolean).join(' · '))}</p><div class="big"><b>${p.own}</b> su ${p.tot} ${unit}${e.previsti ? ' · ' + esc(e.previsti) + ' previsti' : ''}</div>${progHtml(p)}${e.note ? `<p class="nt">${esc(e.note)}</p>` : ''}</div>
  <div class="tools"><button class="btn pri" data-a="acupd">Aggiorna da AnimeClick</button><span class="seg"><button data-a="lay" data-v="grid" aria-pressed="${UI.lay !== 'list'}" aria-label="Griglia">${ICON.grid}</button><button data-a="lay" data-v="list" aria-pressed="${UI.lay === 'list'}" aria-label="Lista">${ICON.list}</button></span><button class="btn" data-a="rap" aria-pressed="${UI.rap}">Spunta rapida</button>${ns.length ? '<button class="btn" data-a="autocv">Copertine</button>' : ''}${it ? `<button class="btn" data-a="add-item">+ ${e.tipo === 'mondo' ? 'Lingua' : isVar(e) ? 'Variant' : 'Volume'}</button>` : '<button class="btn" data-a="plus1">+1 uscito</button>'}${isWorld(e) && worldMissing(e).length ? `<button class="btn pri" data-a="wcat">+ Tutte le lingue del vol. 1 (${worldMissing(e).length})</button>` : ''}<button class="btn" data-a="edit-ed">Modifica</button></div>
  ${UI.rap ? '<p class="hint">Spunta rapida: tocca un volume per segnarlo come posseduto o per toglierlo.</p>' : ''}`;
  if (canVar(e) && !ns.length) h += `<p class="empty">Ancora nessuna variant: premi «Aggiorna da AnimeClick» e l'app cerca tutte quelle uscite per ${esc(o.nome)}.</p>`;
  else if (!ns.length && !(isWorld(e) && worldVols(e).length)) h += `<p class="empty">${it ? 'Nessun elemento ancora: aggiungilo con il pulsante qui sopra.' : 'Indica quanti volumi sono usciti con «Modifica» o «+1 uscito».'}</p>`;
  else if (isWorld(e)) h += `<div class="grid">${worldVols(e).map(([vol, list]) => worldTile(e, vol, list)).join('')}</div>`;
  else if (isVar(e)) h += `<div class="grid">${varGroups(e).map(([vol, list]) => varTile(e, vol, list)).join('')}</div>`;
  else if (it && UI.lay !== 'list') h += `<div class="grid">${itemGroups(e).map((g) => (g.list.length > 1 ? grpTile(e, g) : tile(e, +g.list[0].n))).join('')}</div>`;
  else h += UI.lay === 'list' ? `<div class="list">${ns.map((n) => row(e, n)).join('')}</div>` : `<div class="grid">${ns.map((n) => tile(e, n)).join('')}</div>`;
  return h + '</div>';
}
function tile(e, n, act = 'vol') {
  const cs = at(e, n), own = cs.some((x) => x.own), w = !own && cs.some((x) => x.wish), it = itemOf(e, n);
  const variant = cs.some((x) => x.own && x.v !== 'Regolare');
  const unread = own && !isRead(e, n);
  const tot = cs.reduce((s, x) => s + (x.own ? qty(x) : 0), 0);
  return `<button class="cv${own ? '' : ' off'}" data-a="${act}" data-id="${esc(e.id)}" data-n="${n}" aria-label="${esc(label(e, n) + (own ? ', posseduto' + (tot > 1 ? ', ' + tot + ' copie' : '') : w ? ', nella wishlist' : ', mancante') + (isRead(e, n) ? ', letto' : ''))}">${coverHtml(e, n, variant ? 'VAR' : '', isRead(e, n))}<span class="num">${unread ? '<i title="Da leggere"></i>' : ''}${esc(it ? it.t : n)}${tot > 1 ? `<small class="qt">×${tot}</small>` : ''}${w ? '<em class="w">♥</em>' : ''}</span></button>`;
}
function row(e, n) {
  const all = at(e, n), cs = all.filter((x) => x.own), own = cs.length > 0, w = !own && all.some((x) => x.wish), it = itemOf(e, n), spent = cs.reduce((s, x) => s + (+x.prezzo || 0), 0);
  return `<button class="lr${own ? ' on' : ' off'}" data-a="vol" data-id="${esc(e.id)}" data-n="${n}">${coverHtml(e, n)}<span class="lt"><b>${esc(label(e, n))}</b><span class="mut">${own ? esc(cs.map((x) => x.v + (qty(x) > 1 ? ' ×' + qty(x) : '')).join(', ')) + (isRead(e, n) ? ' · letto' : ' · da leggere') : (w ? 'Nella wishlist' : 'Mancante') + (isRead(e, n) ? ' · letto' : '')}${it && it.ed ? ' · ' + esc(it.ed) : ''}</span></span><span class="lp">${spent ? eur(spent) : ''}</span><span class="ck">${own ? ICON.check : ''}</span></button>`;
}

// Spostare un elemento (variant, speciale…) in un'altra edizione della stessa serie, con copie e copertina
async function moveItem(e, n, to) {
  const it = itemOf(e, n);
  if (!it || !to) return;
  const nn = Math.max(0, ...nums(to)) + 1;
  const ni = { ...it, n: nn, t: !isVar(to) && it.vol != null && isVar(e) ? `${it.t} ${it.vol}`.trim() : it.t };
  if (!isVar(to)) delete ni.vol;
  else if (ni.vol == null) ni.vol = 0;
  await put('edizioni', to.id, { ...to, items: [...(to.items || []), ni] });
  for (const c of at(e, n)) { const { id, ...d } = c; await put('copie', cid(to.id, nn, c.v), { ...d, ed: to.id, opera: to.opera, n: nn }); await del('copie', id); }
  const oid = e.id + '_' + n;
  if (S.cover[oid]) {
    try { const r = await api('POST', `/api/cover/${encodeURIComponent(oid)}/move`, { to: to.id + '_' + nn }); if (r.cover) S.cover[r.cover.id] = r.cover; } catch {}
    delete S.cover[oid];
  }
  const src = S.ed[e.id];
  await put('edizioni', e.id, { ...src, items: (src.items || []).filter((i) => +i.n !== n), exclude: it.acId ? [...new Set([...(src.exclude || []), String(it.acId)])] : src.exclude || [] });
}
async function excludeItem(e, n) {
  const it = itemOf(e, n);
  for (const c of at(e, n)) await del('copie', c.id);
  const oid = e.id + '_' + n;
  if (S.cover[oid]) { delete S.cover[oid]; api('DELETE', `/api/cover/${encodeURIComponent(oid)}`).catch(() => {}); }
  const src = S.ed[e.id];
  await put('edizioni', e.id, { ...src, items: (src.items || []).filter((i) => +i.n !== n), exclude: [...new Set([...(src.exclude || []), String(it.acId)])] });
}

// Variant: volumi raggruppati per numero; toccando un volume si vedono tutte le sue variant
function varGroups(e) {
  const g = new Map();
  for (const i of e.items || []) for (const v of itemVols(e, i)) { if (!g.has(v)) g.set(v, []); g.get(v).push(i); }
  return [...g.entries()].sort((a, b) => a[0] - b[0]);
}
// volume 1 nel mondo delle serie note: lingua, paese, editore, ISBN (ol = copertina su Open Library; volA = 3 in 1)
const WORLD_CAT = { 'one piece': [
    {"t": "Giapponese", "paese": "Giappone", "ed": "Shueisha", "isbn": "9784088725093", "ol": 1041510},
    {"t": "Inglese", "paese": "Stati Uniti", "ed": "VIZ Media", "isbn": "9781569319017", "ol": 813900},
    {"t": "Inglese", "paese": "Regno Unito", "ed": "Gollancz", "isbn": "9780575078680"},
    {"t": "Francese", "paese": "Francia", "ed": "Glénat · Édition originale", "isbn": "9782723488525", "ol": 11981574},
    {"t": "Tedesco", "paese": "Germania", "ed": "Carlsen", "isbn": "9783551745811", "ol": 1020563},
    {"t": "Spagnolo", "paese": "Spagna", "ed": "Planeta Cómic", "isbn": "9788468471525", "ol": 7238874},
    {"t": "Catalano", "paese": "Spagna", "ed": "Planeta Cómic · 3 in 1", "isbn": "9788411406758", "volA": 3},
    {"t": "Spagnolo", "paese": "Messico", "ed": "Panini México", "isbn": "9786075280073"},
    {"t": "Spagnolo", "paese": "Argentina", "ed": "Larp Editores", "isbn": "9789872462857"},
    {"t": "Portoghese", "paese": "Brasile", "ed": "Panini Brasil", "isbn": "9788573516975"},
    {"t": "Portoghese", "paese": "Portogallo", "ed": "Devir · 3 in 1", "isbn": "9789895595402", "volA": 3},
    {"t": "Polacco", "paese": "Polonia", "ed": "J.P. Fantastica", "isbn": "9788374712019"},
    {"t": "Russo", "paese": "Russia", "ed": "Eksmo", "isbn": "9785699550883"},
    {"t": "Russo", "paese": "Russia", "ed": "Azbuka · 3 in 1", "isbn": "9785389163188", "volA": 3},
    {"t": "Ceco", "paese": "Repubblica Ceca", "ed": "Crew", "isbn": "9788076795648"},
    {"t": "Svedese", "paese": "Svezia", "ed": "Carlsen Comics", "isbn": "9789163828997", "ol": 15108306},
    {"t": "Danese", "paese": "Danimarca", "ed": "Faraos", "isbn": "9788771766981"},
    {"t": "Norvegese", "paese": "Norvegia", "ed": "Outland", "isbn": "9788284010823"},
    {"t": "Finlandese", "paese": "Finlandia", "ed": "Sangatsu Manga", "isbn": "9789521607110"},
    {"t": "Turco", "paese": "Turchia", "ed": "Gerekli Şeyler", "isbn": "9786055686420", "ol": 12237223},
    {"t": "Coreano", "paese": "Corea del Sud", "ed": "Daewon C.I.", "isbn": "9788925285641"},
    {"t": "Cinese", "paese": "Cina", "ed": "Zhejiang People's Fine Arts", "isbn": "9787534023903"},
    {"t": "Cinese tradizionale", "paese": "Taiwan", "ed": "Tong Li", "isbn": "9789861125794"},
    {"t": "Thailandese", "paese": "Thailandia", "ed": "Siam Inter Comics", "isbn": "9786165890977"},
    {"t": "Indonesiano", "paese": "Indonesia", "ed": "Elex Media Komputindo", "isbn": "9789792039504"},
    {"t": "Vietnamita", "paese": "Vietnam", "ed": "Kim Đồng", "isbn": "9786042040730"}
] };
const worldCat = (e) => WORLD_CAT[String(S.opere[e.opera]?.nome || '').trim().toLowerCase()] || [];
// voci del catalogo che mancano nell'edizione (per ISBN, oppure stessa lingua e paese senza ISBN)
function worldMissing(e) {
  const its = e.items || [];
  return worldCat(e).filter((c) => !its.some((i) => i.isbn === c.isbn));
}
async function worldAddCat(e) {
  const its = [...(e.items || [])], fill = [];
  let next = Math.max(0, ...its.map((i) => +i.n)) + 1, added = 0, upd = 0;
  for (const c of worldMissing(e)) {
    const same = its.find((i) => !i.isbn && itemVol(e, i) === 1 && nrm(paeseOf(i)) === nrm(c.paese) && nrm(String(i.t || '').split(/[\s(]/)[0]) === nrm(c.t.split(' ')[0]));
    if (same) { same.isbn = c.isbn; if (!same.ed) same.ed = c.ed; if (!same.paese) same.paese = c.paese; upd++; fill.push([+same.n, c]); continue; }
    const it = { n: next++, vol: 1, t: c.t, paese: c.paese, ed: c.ed, isbn: c.isbn };
    if (c.volA) it.volA = c.volA;
    its.push(it); added++; fill.push([it.n, c]);
  }
  await put('edizioni', e.id, { ...e, items: its });
  render();
  note(`${added} lingue aggiunte${upd ? `, ${upd} completate con l'ISBN` : ''}. Ora cerco le copertine…`);
  let ok = 0, tried = 0;
  for (const [n, c] of fill) {
    const id = e.id + '_' + n;
    if (S.cover[id]) continue;
    tried++;
    for (const body of [c.ol ? { url: `https://covers.openlibrary.org/b/id/${c.ol}-L.jpg` } : null, { isbn: c.isbn }].filter(Boolean)) {
      try { const r = await api('POST', `/api/cover/${encodeURIComponent(id)}/fetch`, body); S.cover[id] = r.cover; ok++; render(); break; } catch {}
    }
  }
  note(`Fatto: ${added} lingue aggiunte, ${ok} copertine trovate${tried - ok > 0 ? `; per le altre ${tried - ok} usa «Cerca copertina» o una foto` : ''}.`);
}
// lingua di un libro nel mondo (prima parola: «Inglese», «Cinese tradizionale» → inglese, cinese)
const langKey = (i) => nrm(String(i.t || paeseOf(i) || '').split(/[\s(·,-]/)[0]) || 'n' + i.n;
const langName = (list) => String(list[0]?.t || paeseOf(list[0]) || 'Lingua').split(/[\s(·,-]/)[0];
function langGroups(e, list) {
  const g = new Map();
  for (const i of list) { const k = langKey(i); if (!g.has(k)) g.set(k, []); g.get(k).push(i); }
  return [...g.entries()];
}
// le copie in italiano di un volume della serie che hai nelle altre edizioni (regolari, edicola, variant)
function itaCopies(opId, vol) {
  const out = [];
  for (const x of eds(opId)) {
    if (!['regolare', 'edicola', 'variant'].includes(x.tipo) || (x.lingua && !/^ital/i.test(x.lingua))) continue;
    const ns = isItems(x) ? (x.items || []).filter((i) => itemVols(x, i).includes(vol)).map((i) => +i.n) : vol <= prog(x).tot ? [vol] : [];
    for (const n of ns) if (has(x, n)) out.push([x, n]);
  }
  return out;
}
// volumi nel mondo: solo i volumi che hai in qualche lingua (l'italiano lo prende dalle tue edizioni)
function worldVols(e) {
  const o = S.opere[e.opera] || {}, g = new Map(varGroups(e));
  const regs = eds(e.opera).filter((x) => x.tipo === 'regolare' && !isItems(x)).map((x) => +x.usciti || 0);
  const last = Math.min(2000, Math.max(0, ...g.keys(), +o.jp || 0, ...regs));
  return Array.from({ length: last }, (_, k) => [k + 1, g.get(k + 1) || []]).filter(([v, l]) => l.length || itaCopies(e.opera, v).length);
}
function worldTile(e, vol, list) {
  const ita = itaCopies(e.opera, vol);
  const owned = list.filter((i) => has(e, +i.n)).length + (ita.length ? 1 : 0), nl = new Set(list.map(langKey)).size + (ita.length ? 1 : 0);
  const mine = list.find((i) => has(e, +i.n) && coverOf(e, +i.n)), anyC = list.find((i) => coverOf(e, +i.n));
  const [ce, cn] = mine ? [e, +mine.n] : ita.find(([x, n]) => coverOf(x, n)) || (anyC ? [e, +anyC.n] : ita[0] || [e, +list[0].n]);
  const fl = [...new Set([ita.length ? flagOf('Italia') : '', ...list.filter((i) => has(e, +i.n)).map((i) => flagOf(paeseOf(i)))].filter(Boolean))];
  const flags = fl.slice(0, 3).join('') + (fl.length > 3 ? `<small>+${fl.length - 3}</small>` : '');
  return `<button class="cv${owned ? '' : ' off'}" data-a="varvol" data-id="${esc(e.id)}" data-vol="${vol}" aria-label="Volume ${vol}, ${nl} lingue">${coverHtml(ce, cn, nl > 1 ? nl + ' LINGUE' : '', ce === e && isRead(e, cn))}<span class="num">${vol}${flags ? ` <span class="wf">${flags}</span>` : ''}</span></button>`;
}
// l'italiano nella finestra del volume: una copertina che apre tutte le tue copie in italiano
function itaCard(e, vol) {
  const ita = itaCopies(e.opera, vol);
  if (!ita.length) return '';
  const [x, n] = ita.find(([y, m]) => coverOf(y, m)) || ita[0];
  return `<div class="vgi on"><button class="cv" data-a="itacp" data-vol="${vol}" aria-label="Volume ${vol} in italiano: ${ita.length} copie">${coverHtml(x, n, ita.length > 1 ? ita.length + ' COPIE' : '')}<span class="flag" aria-hidden="true">${flagOf('Italia')}</span></button><b>Italiano</b><span class="small">${ita.length} ${ita.length === 1 ? 'copia' : 'copie'} dalle tue edizioni</span><button class="vtog" data-a="itacp" data-vol="${vol}" aria-pressed="true">Vedi ${ita.length === 1 ? 'la copia' : 'tutte'}</button></div>`;
}
function drawItaCopies(vol) {
  const e = S.ed[UI.ed];
  if (!e) return;
  const ita = itaCopies(e.opera, vol);
  UI.sh = { k: 'ita', vol };
  openSheet(`Volume ${vol} in italiano · ${ita.length} ${ita.length === 1 ? 'copia' : 'copie'}`, `<p><button class="btn" data-a="varvol" data-vol="${vol}">‹ Volume ${vol} nel mondo</button></p><div class="vgal">${ita.map(([x, n]) => `<div class="vgi on"><button class="cv" data-a="itaed" data-id="${esc(x.id)}" aria-label="${esc(x.nome)}: apri l'edizione">${coverHtml(x, n, '', isRead(x, n))}</button><b>${esc(x.nome)}</b><span class="small">${esc([x.editore, isItems(x) ? itTitle((x.items || []).find((i) => +i.n === n)) : 'Vol. ' + n].filter(Boolean).join(' · '))}</span></div>`).join('')}</div><p class="small" style="margin-top:14px">Tocca una copertina per aprire la sua edizione.</p>`);
}
function varTile(e, vol, list) {
  const owned = list.filter((i) => has(e, +i.n)).length, w = !owned && list.some((i) => wants(e, +i.n));
  const first = list.find((i) => has(e, +i.n) && coverOf(e, +i.n)) || list.find((i) => coverOf(e, +i.n)) || list[0];
  return `<button class="cv${owned ? '' : ' off'}" data-a="varvol" data-id="${esc(e.id)}" data-n="${+first.n}" data-vol="${vol}" aria-label="Volume ${vol}, ${list.length} variant">${coverHtml(e, +first.n, list.length > 1 ? list.length + ' VAR' : '', isRead(e, +first.n))}<span class="num">${vol ? 'Vol. ' + vol : 'Altro'}${owned ? ` · ${owned}/${list.length}` : ''}${w ? '<em class="w">♥</em>' : ''}</span></button>`;
}
// Gruppi nelle edizioni a elenco: stesso titolo senza il numero finale (es. «Gold: Il Film - Anime Comics 1» e «… 2»)
const itTitle = (i) => (i && +i.nv ? `${baseTitle(i.t)} ${+i.nv}` : String(i?.t || ''));
const baseTitle = (t) => String(t || '').replace(/[\s.,:–-]*(?:vol(?:ume)?\.?|n\.|nr\.?|#)?\s*\d{1,4}\s*$/i, '').trim() || String(t || '');
// un volume di una serie in più parti: se sai quanti sono, aggiunge quelli che mancano con lo stesso titolo
function withSiblings(items, it) {
  if (!it) return items;
  const base = baseTitle(it.t), key = nrm(base), nt = +it.nt || 0;
  let out = items.map((i) => (nrm(baseTitle(i.t)) === key && i !== it && nt ? { ...i, nt } : i));
  if (!nt || !+it.nv) return out;
  let next = Math.max(0, ...out.map((i) => +i.n)) + 1;
  for (let k = 1; k <= nt; k++) {
    if (out.some((i) => nrm(baseTitle(i.t)) === key && (+i.nv === k || (!+i.nv && /\d+\s*$/.test(i.t) && +/(\d+)\s*$/.exec(i.t)[1] === k)))) continue;
    out.push({ n: next++, t: base, nv: k, nt, ed: it.ed || '', isbn: '' });
  }
  return out;
}
function itemGroups(e) {
  const g = new Map();
  for (const i of e.items || []) { const k = nrm(baseTitle(i.t)) || 'n' + i.n; if (!g.has(k)) g.set(k, { key: k, title: baseTitle(i.t), list: [] }); g.get(k).list.push(i); }
  for (const x of g.values()) x.list.sort((a, b) => (+a.nv || 1e4) - (+b.nv || 1e4) || a.n - b.n);
  return [...g.values()];
}
function grpTile(e, g) {
  const list = g.list, owned = list.filter((i) => has(e, +i.n)).length, w = !owned && list.some((i) => wants(e, +i.n));
  const first = list.find((i) => has(e, +i.n) && coverOf(e, +i.n)) || list.find((i) => coverOf(e, +i.n)) || list[0];
  return `<button class="cv${owned ? '' : ' off'}" data-a="grp" data-id="${esc(e.id)}" data-n="${+first.n}" data-key="${esc(g.key)}" aria-label="${esc(g.title)}, ${list.length} volumi">${coverHtml(e, +first.n, list.length + ' VOL')}<span class="num">${esc(g.title)}${owned ? ` · ${owned}/${list.length}` : ''}${w ? '<em class="w">♥</em>' : ''}</span></button>`;
}
// Scheda con più elementi (le variant di un volume, o i volumi di un gruppo)
function drawItemList(title, list, back, what = 'volume', pre = '') {
  const e = S.ed[UI.ed];
  if (!e) return;
  index();
  UI.sh = { k: 'list', back };
  if (UI.delN && !list.some((i) => +i.n === UI.delN)) UI.delN = null;
  openSheet(title, `<div class="vgal">${pre}${list.map((i) => {
    const n = +i.n, own = has(e, n), w = wants(e, n), wd = isWorld(e), pa = wd ? paeseOf(i) : '', t = wd ? pa || i.t || 'Lingua' : itTitle(i) || 'Variant', fl = wd ? flagOf(pa) : '';
    return `<div class="vgi${own ? ' on' : ''}"><button class="cv${own ? '' : ' off'}" data-a="varopen" data-id="${esc(e.id)}" data-n="${n}" aria-label="${esc(t)}: apri">${coverHtml(e, n, '', !wd && isRead(e, n))}${fl ? `<span class="flag" aria-hidden="true">${fl}</span>` : ''}</button><b>${esc(t)}</b>${wd && i.t && nrm(i.t) !== nrm(pa) ? `<span class="small">${esc(i.t)}${i.ed ? ' · ' + esc(i.ed) : ''}</span>` : ''}${wd && omniLabel(e, i) ? `<span class="small omni">${esc(omniLabel(e, i))}</span>` : ''}<button class="vtog" data-a="vartog" data-n="${n}" aria-pressed="${own}">${own ? ICON.check + " Ce l'hai" : w ? '♥ Lo vuoi · segna come mio' : 'Segna come mio'}</button><div class="vact"><button data-a="varopen" data-n="${n}">Modifica</button><button class="dl" data-a="itdel" data-n="${n}">${UI.delN === n ? 'Tocca di nuovo' : 'Elimina'}</button></div></div>`;
  }).join('')}</div>${isWorld(e) && back?.vol ? `<p><button class="btn" data-a="wadd" data-vol="${back.vol}">+ Lingua per il vol. ${back.vol}</button></p>` : ''}<p class="small" style="margin-top:14px">Tieni premuta una copertina per vederla a tutto schermo; toccala per prezzo, data, foto e wishlist.</p>`);
}
function drawVarVol(vol) {
  const e = S.ed[UI.ed];
  if (!e) return;
  const list = (e.items || []).filter((i) => itemVols(e, i).includes(vol));
  if (isWorld(e)) list.sort((a, b) => (has(e, +b.n) - has(e, +a.n)) || paeseOf(a).localeCompare(paeseOf(b)));
  if (!isWorld(e)) { drawItemList(`Volume ${vol} · ${list.length} variant`, list, { k: 'varvol', vol }, 'elemento'); return; }
  const gs = langGroups(e, list), multi = gs.filter(([, l]) => l.length > 1), single = gs.filter(([, l]) => l.length === 1).map(([, l]) => l[0]);
  const nl = gs.length + (itaCopies(e.opera, vol).length ? 1 : 0);
  drawItemList(`Volume ${vol} · ${nl} ${nl === 1 ? 'lingua' : 'lingue'}`, single, { k: 'varvol', vol }, 'elemento', itaCard(e, vol) + multi.map(([k, l]) => langCard(e, vol, k, l)).join(''));
}
// una lingua con più edizioni (es. inglese USA e UK): una copertina che le apre tutte
function langCard(e, vol, k, l) {
  const own = l.filter((i) => has(e, +i.n)), f = own.find((i) => coverOf(e, +i.n)) || l.find((i) => coverOf(e, +i.n)) || own[0] || l[0];
  const fl = flagOf(own[0] ? paeseOf(own[0]) : LINGUE[k] || paeseOf(l[0]));
  return `<div class="vgi${own.length ? ' on' : ''}"><button class="cv${own.length ? '' : ' off'}" data-a="wlang" data-vol="${vol}" data-k="${esc(k)}" aria-label="${esc(langName(l))}: ${l.length} edizioni">${coverHtml(e, +f.n, l.length + ' EDIZIONI', false)}${fl ? `<span class="flag" aria-hidden="true">${fl}</span>` : ''}</button><b>${esc(langName(l))}</b><span class="small">${own.length ? `ne hai ${own.length} su ${l.length}` : `${l.length} edizioni`} · ${esc([...new Set(l.map(paeseOf).filter(Boolean))].join(', '))}</span><button class="vtog" data-a="wlang" data-vol="${vol}" data-k="${esc(k)}" aria-pressed="${own.length > 0}">Vedi le ${l.length} edizioni</button></div>`;
}
function drawLang(vol, k) {
  const e = S.ed[UI.ed];
  if (!e) return;
  const l = (e.items || []).filter((i) => itemVols(e, i).includes(vol) && langKey(i) === k).sort((a, b) => (has(e, +b.n) - has(e, +a.n)) || paeseOf(a).localeCompare(paeseOf(b)));
  if (l.length < 2) { drawVarVol(vol); return; }
  drawItemList(`Volume ${vol} · ${langName(l)} · ${l.length} edizioni`, l, { k: 'wlang', vol, key: k }, 'elemento', `<p style="grid-column:1/-1"><button class="btn" data-a="varvol" data-vol="${vol}">‹ Volume ${vol} nel mondo</button></p>`);
}
function drawGroup(key) {
  const e = S.ed[UI.ed];
  if (!e) return;
  const g = itemGroups(e).find((x) => x.key === key);
  if (!g) { closeSheet(); return; }
  drawItemList(`${g.title} · ${g.list.length} volumi`, g.list, { k: 'grp', key });
}
// torna alla scheda di partenza se ha ancora elementi
function reopenBack(b) {
  const e = S.ed[UI.ed];
  if (!b || !e) return;
  if (b.k === 'varvol' && (e.items || []).some((i) => itemVols(e, i).includes(b.vol))) drawVarVol(b.vol);
  if (b.k === 'wlang') drawLang(b.vol, b.key);
  if (b.k === 'grp' && itemGroups(e).some((x) => x.key === b.key && x.list.length)) drawGroup(b.key);
}
// stesso volume con titoli scritti in modo diverso: stesso numero e le parole che lo distinguono contenute l'una nell'altra
const STOPW = new Set(['il', 'la', 'lo', 'i', 'gli', 'le', 'l', 'di', 'del', 'della', 'dei', 'e', 'the', 'of', 'film', 'movie', 'anime', 'comics', 'comic', 'vol', 'volume', 'edizione', 'manga']);
function itemKey(t, n, serie) {
  const sw = new Set(nrm(serie).split(' '));
  let num = n != null && n !== '' ? +n : null;
  const m = /(\d{1,4})\s*$/.exec(nrm(t));
  if (num == null && m) num = +m[1];
  const words = nrm(t).replace(/\d{1,4}\s*$/, '').split(' ').filter((w) => w && !STOPW.has(w) && !sw.has(w));
  return { num, words: new Set(words) };
}
function sameKey(a, b) {
  if ((a.num || 1) !== (b.num || 1) || !a.words.size || !b.words.size) return false;
  const [x, y] = a.words.size <= b.words.size ? [a.words, b.words] : [b.words, a.words];
  // uguali, oppure il più corto ha almeno due parole tutte nell'altro ("Blue" non è "Blue Deep")
  return [...x].every((w) => y.has(w)) && (x.size === y.size || x.size >= 2);
}
// doppioni nati da «Aggiorna da AnimeClick»: tiene il volume scritto da te e gli passa il collegamento
async function mergeDupes(e) {
  if (!e || !isItems(e) || isVar(e) || isWorld(e)) return;
  const serie = S.opere[e.opera]?.nome || '';
  const items = e.items || [], drop = new Map();
  for (const a of items) {
    if (!a.acId || drop.has(a.n) || at(e, +a.n).length) continue;
    const ka = itemKey(itTitle(a), a.nv, serie);
    const mine = items.find((b) => b !== a && !b.acId && !drop.has(b.n) && sameKey(ka, itemKey(itTitle(b), b.nv, serie)));
    if (mine) drop.set(a.n, mine.n);
  }
  if (!drop.size) return;
  const keep = new Map([...drop].map(([from, to]) => [to, items.find((i) => i.n === from).acId]));
  const out = items.filter((i) => !drop.has(i.n)).map((i) => (keep.has(i.n) ? { ...i, acId: keep.get(i.n) } : i));
  for (const n of drop.keys()) { const id = e.id + '_' + n; if (S.cover[id]) { delete S.cover[id]; api('DELETE', `/api/cover/${encodeURIComponent(id)}`).catch(() => {}); } }
  await put('edizioni', e.id, { ...e, items: out });
  note(drop.size === 1 ? 'Unito 1 doppione arrivato da AnimeClick.' : `Uniti ${drop.size} doppioni arrivati da AnimeClick.`);
}
// «Aggiorna da AnimeClick» in un'edizione qualsiasi
async function acUpdate(e) {
  const o = S.opere[e.opera] || {};
  if (!o.animeclick) { autoCovers(); return; }
  if (canVar(e)) { varSync(); return; }
  if (isWorld(e)) { runAuto(); return; }
  if (!isItems(e)) {
    if (!e.ac) { acMap(true); return; }
    const job = { k: 'acupd' };
    UI.sh = job;
    openSheet('Aggiorna da AnimeClick', '<p class="small">Controllo i volumi usciti su AnimeClick…</p>');
    try {
      const r = await api('GET', `/api/ac/${encodeURIComponent(e.opera)}?refresh=1`);
      const g = r.groups.find((x) => x.prefix === e.ac);
      if (g?.max > (+e.usciti || 0)) { await put('edizioni', e.id, { ...S.ed[e.id], usciti: g.max }); note(`Su AnimeClick risultano ${g.max} volumi: totale aggiornato.`); }
      delete PRICES[e.opera]; await fetchPrices(S.ed[e.id]);
    } catch (err) { if (UI.sh === job) $('#shB').innerHTML = `<p class="err">${esc(err.message)}</p>`; return; }
    if (UI.sh === job) runAuto();
    return;
  }
  // speciali, film, spin-off: volumi di AnimeClick non ancora in libreria
  const job = { k: 'acpick' };
  UI.sh = job;
  openSheet('Aggiorna da AnimeClick', '<p class="small">Cerco su AnimeClick i volumi che non hai ancora in libreria…</p>');
  let rows;
  try { rows = (await api('GET', `/api/ac/${encodeURIComponent(e.opera)}/rows?refresh=1&ed=${encodeURIComponent(e.id)}`)).rows; }
  catch (err) { if (UI.sh === job) $('#shB').innerHTML = `<p class="err">${esc(err.message)}</p>`; return; }
  const all = eds(e.opera), on = nrm(o.nome);
  const ids = new Set(all.flatMap((x) => [...(x.items || []).map((i) => String(i.acId || '')), ...(x.exclude || [])]).filter(Boolean));
  const strip = (t) => nrm(t).replace(on, '').replace(/\b(il|la|lo|i|gli|le|di|del|della)\b/g, '').replace(/\s+/g, ' ').trim();
  const titles = new Set(all.flatMap((x) => (x.items || []).map((i) => strip(itTitle(i)))));
  const keys = all.flatMap((x) => (x.items || []).map((i) => itemKey(itTitle(i), i.nv, o.nome)));
  const linked = new Set(all.map((x) => x.ac).filter(Boolean));
  const maxN = {};
  for (const r of rows) if (r.n != null && !r.reprint) maxN[r.prefix] = Math.max(maxN[r.prefix] || 0, r.n);
  // le serie numerate lunghe (o col titolo della serie e basta) sono edizioni normali, non volumi speciali
  const isRegular = (r) => r.n != null && (maxN[r.prefix] > 6 || nrm(r.prefix) === on);
  const words = nrm(e.nome).split(' ').filter((w) => w.length > 2 && !['volumi', 'speciali', 'edizione', 'altri'].includes(w));
  const cands = rows.filter((r) => !r.reprint && !ids.has(r.id) && (r.own || (!(r.n != null && linked.has(r.prefix)) && !isRegular(r)) && !/variant|limited|celebration|anniversar/i.test(r.prefix)) && !titles.has(strip(r.t)) && !keys.some((k) => sameKey(k, itemKey(r.n != null ? r.prefix : r.t, r.n, o.nome))))
    .map((r) => {
      // spin-off che hai già: stesso titolo, così finisce nello stesso gruppo
      if (r.own) return { ...r, tt: r.own, nv: r.n, nt: maxN[r.prefix], pre: true };
      let t = r.n != null ? r.prefix : r.t;
      if (nrm(t).startsWith(on)) t = t.slice(String(o.nome).length).replace(/^[\s\-–:]+/, '') || t;
      return { ...r, tt: t, nv: r.n != null && maxN[r.prefix] > 1 ? r.n : null, nt: r.n != null && maxN[r.prefix] > 1 ? maxN[r.prefix] : null, pre: words.some((w) => nrm(r.t).includes(w)) };
    })
    .sort((a, b) => b.pre - a.pre || a.tt.localeCompare(b.tt) || (a.nv || 0) - (b.nv || 0));
  job.cands = cands;
  if (UI.sh !== job) return;
  $('#shB').innerHTML = cands.length ? `<p>Su AnimeClick ci sono <b>${cands.length}</b> volumi di ${esc(o.nome)} che non hai ancora in nessuna sezione. Spunta quelli da aggiungere a «${esc(e.nome)}».</p><div class="list">${cands.map((c, k) => `<label class="lr"><input type="checkbox" name="acp" value="${k}" ${c.pre ? 'checked' : ''}><span class="lt"><b>${esc(c.tt)}${c.nv ? ' ' + c.nv : ''}</b><span class="mut">${esc(c.t)}${c.cover ? '' : ' · senza copertina'}</span></span></label>`).join('')}</div><p><button class="btn pri" data-a="acadd">Aggiungi i volumi spuntati</button></p><p class="small">Fonte: AnimeClick.it. Quelli che non aggiungi li ritrovi la prossima volta.</p>`
    : `<p>Hai già in libreria tutti i volumi di ${esc(o.nome)} che ci sono su AnimeClick.</p><p><button class="btn" data-a="autocv">Cerca le copertine che mancano</button></p>`;
}
async function acAddPicked(e) {
  const job = UI.sh;
  if (job?.k !== 'acpick') return;
  const picked = [...document.querySelectorAll('input[name=acp]:checked')].map((x) => job.cands[+x.value]).filter(Boolean);
  if (!picked.length) { note('Spunta almeno un volume'); return; }
  const items = [...(e.items || [])];
  let next = Math.max(0, ...items.map((i) => +i.n)) + 1;
  const added = picked.map((c) => { const it = { n: next++, t: c.tt.slice(0, 120), acId: String(c.id), ed: e.editore || '', isbn: '', ...(c.nv ? { nv: c.nv, nt: c.nt } : {}) }; items.push(it); return it; });
  await put('edizioni', e.id, { ...e, items });
  $('#shB').innerHTML = `<p>Aggiunti <b>${added.length}</b> volumi. Scarico le copertine: <b id="apr">0 su ${added.length}</b></p><button class="btn" data-a="astop">Ferma</button>`;
  job.k = 'acimp'; job.stop = false;
  let done = 0;
  for (const it of added) {
    if (UI.sh !== job || job.stop) break;
    const id = e.id + '_' + it.n;
    try { const r = await api('POST', `/api/cover/${encodeURIComponent(id)}/ac`, {}); if (r.cover) { S.cover[id] = r.cover; render(); } } catch {}
    done++;
    if (UI.sh === job) $('#apr').textContent = `${done} su ${added.length}`;
  }
  if (UI.sh === job) $('#shB').innerHTML = `<p>Fatto: ${added.length} volumi aggiunti a «${esc(e.nome)}».</p><button class="btn pri" data-a="close">Chiudi</button>`;
}
async function varSync() {
  const e = S.ed[UI.ed], o = S.opere[e.opera] || {};
  if (!o.animeclick) { autoCovers(); return; }
  const job = { k: 'varsync' };
  UI.sh = job;
  openSheet('Variant da AnimeClick', '<p class="small">Cerco tutte le variant della serie su AnimeClick…</p>');
  let list;
  try { list = (await api('GET', `/api/ac/${encodeURIComponent(e.opera)}/variants?refresh=1`)).variants; }
  catch (err) { if (UI.sh === job) $('#shB').innerHTML = `<p class="err">${esc(err.message)}</p>`; return; }
  const serie = nrm(o.nome);
  const items = [...(e.items || [])];
  let next = Math.max(0, ...items.map((i) => +i.n)) + 1, added = 0;
  for (const v of list) {
    if (items.some((i) => String(i.acId) === String(v.id)) || (e.exclude || []).includes(String(v.id))) continue;
    let t = v.prefix;
    if (nrm(t).startsWith(serie)) t = t.slice(String(o.nome).length).replace(/^[\s\-–:]+/, '') || 'Variant';
    items.push({ n: next++, t, vol: v.n, acId: String(v.id), ed: '', isbn: '' });
    added++;
  }
  items.sort((a, b) => (Number(a.vol) || 0) - (Number(b.vol) || 0) || a.n - b.n);
  await put('edizioni', e.id, { ...e, tipo: 'variant', items });
  const ed = S.ed[e.id];
  const todo = items.filter((i) => i.acId && !S.cover[e.id + '_' + i.n]);
  if (UI.sh !== job) return;
  $('#shB').innerHTML = `<p>${added ? `Trovate <b>${added}</b> variant nuove` : 'Nessuna variant nuova'} (${items.length} in tutto). Scarico le copertine…</p><p><b id="apr">0 su ${todo.length}</b></p><button class="btn" data-a="astop">Ferma</button>`;
  job.stop = false; let done = 0;
  for (const i of todo) {
    if (UI.sh !== job || job.stop) break;
    const id = ed.id + '_' + i.n;
    try { const r = await api('POST', `/api/cover/${encodeURIComponent(id)}/ac`, {}); if (r.cover) { S.cover[id] = r.cover; render(); } } catch {}
    done++;
    if (UI.sh === job) $('#apr').textContent = `${done} su ${todo.length}`;
  }
  if (UI.sh === job) $('#shB').innerHTML = `<p>Fatto: ${items.length} variant in ${varGroups(S.ed[e.id]).length} volumi.</p><p class="small">Fonte: AnimeClick.it. Premi di nuovo «Aggiorna da AnimeClick» quando esce una variant nuova.</p><button class="btn pri" data-a="close">Chiudi</button>`;
}

function ranges(a) { const r = []; for (let i = 0; i < a.length; i++) { const s = a[i]; let e = s; while (a[i + 1] === e + 1) e = a[++i]; r.push(s === e ? '' + s : s + '–' + e); } return r.join(', '); }
function vMiss() {
  let body = '';
  for (const o of opsSorted()) {
    let blk = '';
    for (const e of eds(o.id)) {
      if (isVar(e)) continue; // le variant non sono "mancanti": si cercano dalla wishlist
      const ns = nums(e).filter((n) => !has(e, n));
      if (!ns.length) continue;
      const lab = isItems(e) ? ns.map((n) => label(e, n)).join(', ') : ranges(ns);
      const n0 = bestN(e);
      blk += `<button class="mrow" data-a="goed" data-id="${esc(e.id)}">${n0 ? coverHtml(e, n0) : blankCover('')}<span class="tx" style="flex:1"><b>${esc(e.nome)}</b> <span class="small">· ${ns.length} mancanti</span><br><span class="rg">${esc(lab)}</span></span>${ICON.chev}</button>`;
    }
    if (blk) body += `<h3 class="sec">${esc(o.nome)}</h3>${blk}`;
  }
  return `<div class="wrap"><h2 class="pt">Mancanti</h2>${body || '<p class="empty">Non ti manca niente. Complimenti!</p>'}</div>`;
}
function vWish() {
  const wl = [];
  for (const o of opsSorted()) for (const e of eds(o.id)) for (const n of nums(e)) if (wants(e, n)) wl.push([e, n]);
  return `<div class="wrap"><h2 class="pt">Wishlist</h2><p class="small">${wl.length ? wl.length + (wl.length === 1 ? ' volume che vuoi' : ' volumi che vuoi') + '. Tieni premuto per vederli grandi, tocca per aprirli.' : 'È vuota: apri un volume che ti manca e scegli «Lo voglio».'}</p><div class="wgrid" style="margin-top:12px">${wl.map(([e, n]) => tile(e, n, 'goed')).join('')}</div></div>`;
}

function readStats() {
  const rows = opsSorted().filter((o) => o.read || o.capUltimo).map((o) => {
    const p = readPos(o), at = p.cap || o.capvol?.[p.vol]?.[1] || 0, d = o.capUltimo && at ? o.capUltimo - at : 0;
    return { o, p, d };
  }).sort((a, b) => b.d - a.d);
  if (!rows.length) return '';
  const tot = rows.reduce((t, r) => t + Math.max(0, r.d), 0);
  return `<h3 class="sec">Lettura${tot ? ` · ${tot} capitoli da leggere` : ''}</h3><div class="card">${rows.map(({ o, p, d }) => `<button class="br rrow" data-a="op" data-id="${esc(o.id)}"><span>${esc(o.nome)}</span><span class="mut">${p.cap ? 'cap. ' + p.cap : p.vol ? 'vol. ' + p.vol : '—'}</span><b>${readAll(o) ? 'letto tutto' : d > 0 ? d + ' da leggere' : o.capUltimo && (p.cap || p.vol) ? 'in pari' : ''}</b></button>`).join('')}</div>`;
}
function valueStats(sp, li, va, nva, gain) {
  if (!sp && !li && !nva) return '';
  const d = va - sp;
  gain.sort((a, b) => (b.valore - b.prezzo) - (a.valore - a.prezzo));
  const nm = (c) => { const e = S.ed[c.ed]; return e ? `${S.opere[e.opera]?.nome || ''} · ${e.nome} · ${label(e, c.n)}${c.v !== 'Regolare' ? ' · ' + c.v : ''}` : c.id; };
  return `<h3 class="sec">Valore della collezione</h3><div class="figs"><div class="fig"><b>${eur(sp)}</b>speso</div><div class="fig"><b>${eur(li)}</b>a prezzo di listino</div><div class="fig"><b>${eur(va)}</b>valore attuale</div><div class="fig"><b style="color:${d >= 0 ? 'var(--ok, #2e9d5b)' : 'var(--acc)'}">${d >= 0 ? '+' : '−'}${eur(Math.abs(d))}</b>rispetto alla spesa</div></div>
  <p class="small">Valore attuale: quello che hai scritto nei volumi (${nva}); per gli altri conta il listino, o quanto l'hai pagato.</p>
  ${gain.length ? `<div class="card">${gain.slice(0, 8).map((c) => `<button class="br rrow" data-a="goed" data-id="${esc(c.ed)}" data-n="${c.n}"><span>${esc(nm(c))}</span><span class="mut">${eur(c.prezzo)} → ${eur(c.valore)}</span><b style="color:var(--ok, #2e9d5b)">+${eur(c.valore - c.prezzo)}</b></button>`).join('')}</div>` : ''}`;
}
function vStat() {
  let vol = 0, cop = 0, sp = 0, rd = 0, ur = 0;
  const yr = {}, per = [];
  for (const o of opsSorted()) { vol += progSum(o); per.push({ o, ...progOp(o) }); }
  let li = 0, va = 0, nva = 0;
  const gain = [];
  for (const c of Object.values(S.copie)) if (c.own) { const k = qty(c); cop += k; const pr = (+c.prezzo || 0) * k; sp += pr; li += listOf(c) * k; if (+c.valore) { va += +c.valore * k; nva++; if (+c.prezzo && +c.valore > +c.prezzo) gain.push(c); } else va += (listOf(c) || +c.prezzo || 0) * k; (S.ed[c.ed] ? isRead(S.ed[c.ed], c.n) : c.letto) ? rd++ : ur++; if (pr) { const y = String(c.data || '').slice(0, 4) || 'Senza data'; yr[y] = (yr[y] || 0) + pr; } }
  const ys = Object.keys(yr).sort(), mx = Math.max(1, ...Object.values(yr));
  return `<div class="wrap"><h2 class="pt">Statistiche</h2><div class="figs"><div class="fig"><b>${vol}</b>volumi</div><div class="fig"><b>${cop}</b>copie, variant comprese</div><div class="fig"><b>${eur(sp)}</b>spesa registrata</div><div class="fig"><b>${ur}</b>da leggere · ${rd} letti</div></div>
  ${valueStats(sp, li, va, nva, gain)}${readStats()}<h3 class="sec">Completamento</h3><div class="card">${per.map((x) => `<div class="br"><span>${esc(x.o.nome)}</span><span class="bar"><i style="width:${pct(x)}%"></i></span><b>${pct(x)}%</b></div>`).join('') || '<p>Nessuna serie.</p>'}</div>
  <h3 class="sec">Spesa per anno</h3><div class="card">${ys.length ? ys.map((y) => `<div class="br"><span>${esc(y)}</span><span class="bar"><i style="width:${(yr[y] / mx) * 100}%;background:var(--ink)"></i></span><b>${eur(yr[y])}</b></div>`).join('') : "<p>Inserisci prezzo e data d'acquisto nei volumi per vedere la spesa.</p>"}</div></div>`;
}

const SET_IC = {
  account: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-3.5 3.7-5 7-5s6 1.5 7 5"/></svg>',
  backup: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14"/></svg>',
  excel: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M4 15h16M10 4v16"/></svg>',
  restore: '<svg viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4 4v4h4"/></svg>',
  news: '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>',
};
function vSet() {
  const row = (ic, t, sub, attrs) => `<button ${attrs}><span class="ic">${SET_IC[ic]}</span><span class="tx"><b>${t}</b><span>${sub}</span></span>${ICON.chev}</button>`;
  return `<div class="wrap"><h2 class="pt">Impostazioni</h2>
  <h3 class="sec">Account</h3><div class="setl">${row('account', 'Il mio account', esc(ME?.email || ''), 'data-a="account"')}</div>
  <h3 class="sec">Dati</h3><div class="setl"><a href="/api/backup" download><span class="ic">${SET_IC.backup}</span><span class="tx"><b>Scarica backup</b><span>Serie, edizioni, copie e copertine</span></span>${ICON.chev}</a>${row('excel', 'Esporta per Excel', 'Una riga per ogni copia posseduta o desiderata', 'data-a="xcsv"')}<label><span class="ic">${SET_IC.restore}</span><span class="tx"><b>Ripristina backup</b><span>Sostituisce la libreria con quella del file</span></span>${ICON.chev}<input type="file" accept=".json,application/json" id="imp" hidden></label></div>
  <h3 class="sec">App</h3><div class="setl">${row('news', 'Novità', 'Versione ' + APP_VERSION + ' · cosa è cambiato', 'data-a="news"')}</div>
  <p class="small foot">MyManga ${APP_VERSION}<br>Copertine e totali delle edizioni italiane: AnimeClick.it · Dati dal codice a barre: Open Library e Google Books</p></div>`;
}
function showNews() {
  UI.sh = { k: 'news' };
  openSheet('Novità', `<div class="news">${CHANGELOG.map((c) => `<h4>Versione ${esc(c.version)} · ${esc(c.title)}</h4><p class="small">${esc(c.date.split('-').reverse().join('/'))}</p><ul>${c.groups.flatMap(([, l]) => l).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`).join('')}</div>`);
}
function showAccount() {
  UI.sh = { k: 'account' };
  openSheet('Il mio account', `<p class="mut">${esc(ME?.first_name || '')} · ${esc(ME?.email || '')}</p><div class="menu"><button data-a="pw">Cambia password</button><button class="danger" data-a="logout">Esci</button></div>`);
}

// ---------- anteprima: tenendo premuto su una copertina ----------
// copertina più nitida: una volta per copertina, quando la ingrandisci
const HD = new Map(); // id → versione in alta definizione ('' = non c'è)
let peekId = '';
// scarica l'immagine prima di mostrarla, così la copertina non sparisce mentre arriva
const preload = (u) => new Promise((done, ko) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => done(i), () => done(i)) : done(i)); i.onerror = ko; i.src = u; });
async function sharpen(e, n) {
  const id = e.id + '_' + n, c = S.cover[id];
  if (!c || /foto/.test(c.source || '')) return;
  const key = id + '|' + c.updated_at;
  const show = (u) => { const img = peekId === id && $('#peek:not([hidden]) .cover img'); if (img) img.src = u; };
  const hdUrl = (v) => `/api/cover/${encodeURIComponent(id)}/hd?v=${encodeURIComponent(v)}`;
  try {
    if (!HD.has(key)) {
      HD.set(key, '');
      let r;
      try { r = await api('POST', `/api/cover/${encodeURIComponent(id)}/hd`, {}); } catch (err) { HD.delete(key); throw err; }
      if (r.hd) HD.set(key, r.hd);
      else if (r.cover) {
        await preload(`/api/cover/${encodeURIComponent(id)}?v=${encodeURIComponent(r.cover.updated_at)}`);
        S.cover[id] = r.cover; HD.set(id + '|' + r.cover.updated_at, '');
        show(coverOf(e, n)); render(true);
        return;
      }
    }
    const v = HD.get(key);
    if (v) {
      const u = hdUrl(v), big = await preload(u), now = peekId === id && $('#peek:not([hidden]) .cover img');
      if (now && big.naturalWidth > now.naturalWidth) show(u); // mai al posto di una più grande
    }
  } catch {}
}
function peek(e, n) {
  const o = S.opere[e.opera] || {}, own = has(e, n), it = itemOf(e, n);
  const cs = at(e, n).filter((c) => c.own);
  const p = $('#peek');
  p.className = '';
  p.innerHTML = `${coverHtml(e, n)}<div class="cap"><h3>${esc(o.nome || '')}</h3><p>${esc(e.nome)} · ${esc(it ? it.t : 'Volume ' + n)}</p><p>${own ? 'Ce l\'hai' + (isRead(e, n) ? ' · letto' : ' · da leggere') + (cs.length > 1 ? ' · ' + cs.length + ' versioni' : '') : wants(e, n) ? 'Nella wishlist' : 'Non ce l\'hai'}</p></div>`;
  peekId = e.id + '_' + n;
  p.hidden = false; syncLock();
  sharpen(e, n);
  try { navigator.vibrate?.(12); } catch {}
}
let press = null, pressFired = false;
document.addEventListener('pointerdown', (ev) => {
  const t = ev.target.closest('.cv[data-n]');
  if (!t || !S.ed[t.dataset.id]) return;
  press = { x: ev.clientX, y: ev.clientY, timer: setTimeout(() => { pressFired = true; peek(S.ed[t.dataset.id], +t.dataset.n); }, 420) };
});
document.addEventListener('pointermove', (ev) => { if (press && Math.hypot(ev.clientX - press.x, ev.clientY - press.y) > 10) { clearTimeout(press.timer); press = null; } });
const endPress = () => { if (press) { clearTimeout(press.timer); press = null; } };
document.addEventListener('pointerup', endPress);
document.addEventListener('pointercancel', endPress);
document.addEventListener('contextmenu', (ev) => { if (ev.target.closest('.cv')) ev.preventDefault(); });
// dopo l'anteprima il dito si alza: quel tocco non deve aprire il volume
document.addEventListener('click', (ev) => { if (pressFired) { pressFired = false; ev.stopPropagation(); ev.preventDefault(); } }, true);
$('#peek').addEventListener('click', () => { $('#peek').hidden = true; syncLock(); });

// ======================= accesso =======================
let ME = null;
function showAuth(setup) {
  loaded = false;
  for (const id of ['#top', '#nav', '#search']) $(id).hidden = true;
  closeSheet();
  $('#view').innerHTML = `<div class="auth"><h1>My<span>Manga</span></h1><p>${setup ? 'Primo avvio: crea il tuo accesso. La collezione la vedrai solo tu.' : 'Accedi alla tua libreria.'}</p>
  <form id="fAuth" data-setup="${setup ? 1 : 0}">${setup ? '<label class="small">Nome<input name="first_name" required autocomplete="given-name"></label>' : ''}<label class="small">Email<input name="email" type="email" required autocomplete="email"></label><label class="small">Password<input name="password" type="password" required autocomplete="${setup ? 'new-password' : 'current-password'}"></label>${setup ? '<p class="small">Almeno 10 caratteri, con lettere e numeri.</p>' : ''}<p class="err" id="aErr"></p><button class="btn pri">${setup ? 'Crea accesso' : 'Accedi'}</button></form></div>`;
}
async function boot() {
  try {
    const { user } = await api('GET', '/api/me');
    if (!user) { showAuth((await api('GET', '/api/setup-status')).needsSetup); return; }
    ME = user;
    await load();
    migrateRead();
    givenCovers();
    for (const id of ['#top', '#nav']) $(id).hidden = false;
    $('#ver').textContent = APP_VERSION;
    if (ls.get('upd')) { if (ls.get('upd') === APP_VERSION) note(`Aggiornata alla versione ${APP_VERSION}: tocca il numero in alto per le novità.`); ls.set('upd', ''); }
    fromHash();
  } catch (e) {
    if (!$('.auth')) $('#view').innerHTML = `<p class="wrap load">Non riesco a caricare la libreria: ${esc(e.message)}. <button class="btn" data-a="retry">Riprova</button></p>`;
  }
}

// ======================= foglio in basso =======================
// con una finestra o un'anteprima aperta la pagina sotto non deve scorrere (su iPhone serve bloccare il body)
let lockY = null;
function syncLock() {
  const open = !$('#sheet').hidden || !$('#peek').hidden, b = document.body.style;
  if (open && lockY === null) { lockY = scrollY; Object.assign(b, { position: 'fixed', top: -lockY + 'px', left: '0', right: '0' }); }
  else if (!open && lockY !== null) { const y = lockY; lockY = null; Object.assign(b, { position: '', top: '', left: '', right: '' }); scrollTo(0, y); }
}
function openSheet(t, html) { const was = $('#sheet').hidden; $('#shT').textContent = t; paint($('#shB'), html); $('#sheet').hidden = false; syncLock(); if (was) $('#sheet .shc').scrollTop = 0; }
function closeSheet() {
  if (camStop) { try { camStop(); } catch {} camStop = null; }
  $("#sheet").hidden = true; UI.sh = null; UI.del = false; UI.delN = null; syncLock();
}

function versions(e, n) {
  const vs = ['Regolare'];
  for (const x of e.extra || []) if (+x.n === n && !vs.includes(x.v)) vs.push(String(x.v));
  for (const c of at(e, n)) if (!vs.includes(c.v)) vs.push(c.v);
  return vs;
}
// testo da cercare sui mercatini: serie + edizione (se ha un nome suo) + numero o titolo
function marketQuery(e, n) {
  const o = S.opere[e.opera] || {}, it = itemOf(e, n), on = nrm(o.nome);
  const withSerie = (t) => (nrm(t).includes(on) ? t : `${o.nome} ${t}`);
  if (it) return withSerie(isVar(e) ? `${it.vol || ''} ${it.t || ''}` : itTitle(it)).replace(/\s+/g, ' ').trim();
  const extra = String(e.nome || '').replace(/\(.*?\)/g, '').trim();
  const base = e.ac && nrm(e.ac).includes(on) ? e.ac.replace(/[()]/g, '') : extra && !/^edizione( (regolare|originale|italiana))?$/i.test(extra) ? withSerie(extra) : o.nome;
  return `${base} ${n}`.replace(/\s+/g, ' ').trim();
}
function drawVol() {
  const e = S.ed[UI.ed];
  if (!e || !UI.sh) { closeSheet(); return; }
  index();
  const n = UI.sh.n, it = itemOf(e, n), cv = coverOf(e, n);
  if (!e.listini) fetchPrices(e);
  let h = `<div class="ver"><div class="ph2"><span>${coverHtml(e, n)}</span><span style="display:flex;flex-wrap:wrap;gap:8px;flex:1"><button class="btn pri" data-a="cfind">Cerca copertina</button><label class="btn">Foto<input type="file" accept="image/*" data-cv="1" hidden></label>${cv ? '<button class="btn" data-a="nofoto">Togli</button>' : ''}</span></div><p class="small">Nella libreria la copertina resta in grigio finché non la segni come tua.</p></div>`;
  if (!it) h += `<div class="ver fm"><label>Codice a barre (ISBN) del volume<input data-isbnvol="1" inputmode="numeric" autocomplete="off" value="${esc(e.isbns?.[n] || '')}" placeholder="978… (serve per trovare la copertina)"></label></div>`;
  if (it && isWorld(e)) h += `<div class="ver fm"><div class="two"><label>Lingua<input data-i="t" value="${esc(it.t)}"></label><label>Paese<input data-i="paese" value="${esc(paeseOf(it))}" list="paesiL"></label></div><div class="two"><label>Dal volume<input data-i="vol" type="number" inputmode="numeric" min="1" value="${esc(itemVol(e, it))}"></label><label>Al volume<input data-i="volA" type="number" inputmode="numeric" min="1" value="${esc(+it.volA > itemVol(e, it) ? it.volA : '')}" placeholder="solo se ne contiene più di uno"></label></div><datalist id="paesiL">${Object.keys(PAESI).map((p) => `<option value="${esc(p)}">`).join('')}</datalist></div>`;
  if (it) h += `<div class="ver fm">${isWorld(e) ? '' : `<label>Titolo<input data-i="t" value="${esc(it.t)}"></label>`}<div class="two"><label>Editore<input data-i="ed" value="${esc(it.ed || '')}"></label><label>ISBN<input data-i="isbn" inputmode="numeric" value="${esc(it.isbn || '')}"></label></div>${e.tipo === 'speciale' ? `<div class="two"><label>Volume n.<input data-i="nv" type="number" inputmode="numeric" min="1" max="999" value="${esc(it.nv || '')}" placeholder="—"></label><label>Volumi in tutto<input data-i="nt" type="number" inputmode="numeric" min="1" max="99" value="${esc(it.nt || '')}" placeholder="1"></label></div><p class="small">Se è uno di più volumi: scrivi quanti sono in tutto e l'app aggiunge quelli che mancano.</p>` : ''}</div>`;
  { const q = encodeURIComponent(marketQuery(e, n)); h += `<div class="ver mkt"><span class="small">Quanto vale oggi?</span><a class="btn" href="https://www.ebay.it/sch/i.html?_nkw=${q}&LH_Sold=1&LH_Complete=1" target="_blank" rel="noopener">Venduti su eBay</a><a class="btn" href="https://www.vinted.it/catalog?search_text=${q}" target="_blank" rel="noopener">Cerca su Vinted</a></div>`; }
  const rv = volOf(e, n), so = S.opere[e.opera] || {};
  if (rv) { const cv = so.capvol?.[rv]; h += `<div class="ver rdv"><label class="ck2"><input type="checkbox" data-rv="${rv}" ${isRead(e, n) ? 'checked' : ''}> <b>Letto</b></label><span class="small">Vale per il vol. ${rv} in tutte le edizioni e variant${cv ? ` · cap. ${cv[0]}–${cv[1]}` : ''}</span></div>`; }
  for (const v of versions(e, n)) {
    const c = S.copie[cid(e.id, n, v)] || {};
    const known = v === 'Regolare' || (e.extra || []).some((x) => +x.n === n && x.v === v);
    h += `<section class="ver" data-v="${esc(v)}"><div class="vh"><b>${esc(v === 'Regolare' ? 'Versione regolare' : v)}</b><label class="ck2"><input type="checkbox" data-f="own" ${c.own ? 'checked' : ''}> Ce l'ho</label>${c.own ? (rv ? '' : `<label class="ck2"><input type="checkbox" data-f="letto" ${c.letto ? 'checked' : ''}> Letto</label>`) : `<label class="ck2"><input type="checkbox" data-f="wish" ${c.wish ? 'checked' : ''}> Lo voglio</label>`}</div>
    ${c.own ? `<div class="fl"><label>Copie<input data-f="q" type="number" inputmode="numeric" min="1" max="99" step="1" value="${qty(c)}"></label><label>Prezzo di listino (€)<input data-f="listino" type="text" inputmode="decimal" autocomplete="off" value="${esc(money(c.listino))}" placeholder="${v === 'Regolare' && e.listini?.[n] ? esc(money(e.listini[n])) : '—'}"></label><label>Prezzo di acquisto (€)<input data-f="prezzo" type="text" inputmode="decimal" autocomplete="off" value="${esc(money(c.prezzo))}"></label><label>Valore attuale (€)<input data-f="valore" type="text" inputmode="decimal" autocomplete="off" value="${esc(money(c.valore))}" placeholder="—"></label><label>Data d'acquisto<input data-f="data" type="date" value="${esc(c.data || '')}"></label><label>ISBN / codice<input data-f="isbn" inputmode="numeric" value="${esc(c.isbn || '')}"></label><label>Note<input data-f="note" value="${esc(c.note || '')}"></label></div>${known ? '' : '<div class="ph2"><button class="btn danger" data-a="delver">Elimina versione</button></div>'}` : ''}</section>`;
  }
  h += '<div class="ver fm"><label>Aggiungi una versione (variant, limited, box…)<input id="nv" placeholder="Es. Variant"></label><button class="btn" data-a="addver">Aggiungi versione</button></div>';
  if (it) {
    const others = eds(e.opera).filter((x) => x.id !== e.id && isItems(x));
    h += `<div class="ver fm"><label>Categoria (sposta in un'altra edizione)<select id="mvTo"><option value="">Lascia in «${esc(e.nome)}»</option>${others.map((x) => `<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('')}<option value="__new">Nuova edizione speciale…</option></select></label><label id="mvNewL" hidden>Nome della nuova edizione<input id="mvNew" placeholder="Es. Film e anime comics"></label><button class="btn" data-a="move">Sposta</button>${isVar(e) && it.acId ? '<button class="btn danger" data-a="exclude">Non è una variant: togli</button>' : ''}</div>`;
  }
  if (UI.sh.backList) h = `<p><button class="btn" data-a="backvar">‹ ${UI.sh.backList.k === 'varvol' ? 'Tutte le variant del volume ' + esc(UI.sh.backList.vol) : 'Tutti i volumi del gruppo'}</button></p>` + h;
  if (it) h += `<button class="btn danger" data-a="delitem">${UI.del ? 'Tocca di nuovo per eliminare' : "Elimina dall'elenco"}</button>`;
  openSheet(e.nome + ' · ' + label(e, n), h);
}

// ---------- copertine ----------
async function findCover() {
  const e = S.ed[UI.ed], n = UI.sh.n, id = e.id + '_' + n, isbn = isbnOf(e, n);
  if (isbn) {
    note('Cerco la copertina…');
    try { const r = await api('POST', `/api/cover/${encodeURIComponent(id)}/fetch`, { isbn }); S.cover[id] = r.cover; note(''); render(); drawVol(); return; }
    catch (err) { note(err.message + ': prova con la ricerca.'); }
  }
  const o = S.opere[e.opera] || {}, it = itemOf(e, n);
  // prima l'ISBN, poi serie + numero + editore (il titolo della lingua da solo non trova niente)
  const vol = it ? (byVol(e) ? itemVol(e, it) : '') : n, edit = ((it && it.ed) || e.editore || '').split('·')[0].trim();
  const qs = [isbn, [o.nome, vol, edit].filter(Boolean).join(' '), it && !byVol(e) ? `${o.nome || ''} ${it.t}` : '', [o.nome, vol, it?.t].filter(Boolean).join(' ')].map((x) => String(x || '').trim()).filter((x, i, a) => x && a.indexOf(x) === i);
  openSearch(qs[0] || o.nome || '', qs.slice(1));
}
function openSearch(q, alt = []) {
  const n = UI.sh.n;
  UI.sh = { k: 'search', n };
  openSheet('Cerca copertina', `<form class="fm" id="fSearch"><label>Cosa cerchi<input name="q" value="${esc(q.trim())}" required></label>${alt.length ? `<div class="sqs"><span class="small">Prova anche:</span>${alt.map((x) => `<button type="button" class="chip" data-a="sq" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}<button class="btn pri">Cerca</button></form><p class="small">Tocca la copertina giusta per usarla. Dati da Google Books e Open Library.</p><div id="sres" class="res"></div><p><button class="btn" data-a="backvol">‹ Torna al volume</button></p>`);
  doSearch(q);
}
async function doSearch(q) {
  const box = $('#sres');
  if (!box) return;
  box.innerHTML = '<p class="small">Cerco…</p>';
  try {
    const { results } = await api('GET', '/api/search?q=' + encodeURIComponent(q.trim()));
    const list = results.map((r) => ({ ...r, thumb: safeThumb(r.thumb) })).filter((r) => r.thumb);
    box.innerHTML = list.length ? list.map((r) => `<button class="rc" data-a="pick" data-u="${esc(r.thumb)}"><img src="${esc(r.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer"><b>${esc(r.title)}</b><span class="mut">${esc([r.publisher, r.date].filter(Boolean).join(' · '))}</span></button>`).join('') : '<p class="small">Nessuna copertina trovata: prova con altre parole (per esempio il titolo e il numero) o scatta una foto.</p>';
    // via le immagini vuote (Amazon dà un'immagine di 1 pixel quando non ha la copertina)
    for (const img of box.querySelectorAll('img')) { const drop = () => { img.closest('button')?.remove(); if (!box.querySelector('img')) box.innerHTML = '<p class="small">Nessuna copertina trovata: prova con le altre ricerche qui sopra o scatta una foto.</p>'; }; img.addEventListener('error', drop); img.addEventListener('load', () => { if (img.naturalWidth < 20) drop(); }); }
  } catch (e) { box.innerHTML = `<p class="err">${esc(e.message)}</p>`; }
}

// Copertine di un'intera edizione: prima da AnimeClick (edizioni italiane), poi da Google Books / Open Library
const nrm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const SPECIALI = /new edition|gazzetta|variant|limited|deluxe|celebration|perfect|ultimate|box|color/;
function guessAc(e, gs) {
  if (isItems(e)) return gs.find((g) => g.prefix === '(volumi unici)')?.prefix || '';
  const serie = nrm(S.opere[e.opera]?.nome).split(' '), name = nrm(e.nome + ' ' + (e.editore || ''));
  let best = '', score = 0;
  for (const g of gs) {
    if (g.prefix === '(volumi unici)') continue;
    const extra = nrm(g.prefix).split(' ').filter((w) => w && !serie.includes(w) && w.length > 1);
    let sc;
    if (!extra.length) sc = e.tipo === 'regolare' && !SPECIALI.test(nrm(e.nome)) ? 0.5 : 0;
    else sc = extra.every((w) => name.includes(w)) ? extra.length : 0;
    if (sc > score) { score = sc; best = g.prefix; }
  }
  return best;
}
// copertine indicate nei dati (campo img degli elementi, imgs dell'edizione): si scaricano da sole, una volta
let givenBusy = false;
async function givenCovers() {
  if (givenBusy) return;
  givenBusy = true;
  try {
    for (const e of Object.values(S.ed)) {
      const want = [...(e.items || []).filter((i) => i.img).map((i) => +i.n), ...Object.keys(e.imgs || {}).map(Number)];
      for (const n of [...new Set(want)]) {
        const id = e.id + '_' + n;
        if (S.cover[id] || ls.get('gc_' + id)) continue;
        ls.set('gc_' + id, '1'); // un solo tentativo per volume: poi resta «Cerca copertina»
        try { const r = await api('POST', `/api/cover/${encodeURIComponent(id)}/auto`, {}); if (r.cover) { S.cover[id] = r.cover; render(); } } catch {}
      }
    }
  } finally { givenBusy = false; }
}
function autoCovers() {
  const e = S.ed[UI.ed], o = S.opere[e.opera] || {};
  // serie senza AnimeClick ma con le copertine indicate nei dati (per esempio Whisper): niente richiesta del link
  if (!o.animeclick && (e.imgs || (e.items || []).some((i) => i.img))) { runAuto(true); return; }
  if (!o.animeclick) {
    UI.sh = { k: 'aclink' };
    openSheet('Cerca copertine', `<p>Le copertine delle edizioni italiane le trovo su AnimeClick. Incolla il link della scheda di <b>${esc(o.nome)}</b> su AnimeClick (inizia con https://www.animeclick.it/manga/…).</p><form class="fm" id="fAcLink"><label>Link AnimeClick<input name="u" inputmode="url" autocomplete="off" placeholder="https://www.animeclick.it/manga/…"></label><button class="btn pri">Collega e continua</button></form><p><button class="btn" data-a="autogo">Cerca solo su Google Books</button></p>`);
    return;
  }
  if (!e.ac) { acMap(); return; }
  runAuto();
}
async function acMap(refresh) {
  const e = S.ed[UI.ed];
  const job = { k: 'acmap' };
  UI.sh = job;
  openSheet('Collega ad AnimeClick', '<p class="small">Leggo la pagina delle edizioni su AnimeClick…</p>');
  try {
    const r = await api('GET', `/api/ac/${encodeURIComponent(e.opera)}${refresh ? '?refresh=1' : ''}`);
    if (UI.sh !== job) return;
    const gs = r.groups.filter((g) => isItems(e) || g.prefix !== '(volumi unici)');
    const guess = guessAc(e, gs);
    job.groups = gs;
    $('#shB').innerHTML = `<p>Quale di queste edizioni di AnimeClick è <b>${esc(e.nome)}</b>? Lo chiedo solo la prima volta.</p><div class="list">${gs.map((g) => `<label class="lr"><input type="radio" name="acg" value="${esc(g.prefix)}" ${g.prefix === guess ? 'checked' : ''}><span class="lt"><b>${esc(g.prefix)}</b><span class="mut">${g.max ? 'fino al n. ' + g.max : g.count + ' volumi'} · ${g.covers} copertine</span></span></label>`).join('')}</div><p><button class="btn pri" data-a="acuse">Usa questa e cerca le copertine</button></p><p><button class="btn" data-a="autogo">Nessuna: cerca solo su Google Books</button></p><p class="small">Fonte: AnimeClick.it${r.stale ? ' (copia salvata: la pagina ora non risponde)' : ''}.</p>`;
  } catch (err) {
    if (UI.sh !== job) return;
    $('#shB').innerHTML = `<p class="err">${esc(err.message)}</p><p><button class="btn" data-a="aclinkedit">Cambia il link AnimeClick</button> <button class="btn" data-a="autogo">Cerca solo su Google Books</button></p>`;
  }
}
// Carica da AnimeClick tutta la serie: edizioni, variant, speciali, dati e copertine
async function acImport(opId, url) {
  const o = S.opere[opId];
  if (!o) return;
  const job = { k: 'acimp', stop: false };
  UI.sh = job;
  openSheet('Carica da AnimeClick', `<p>Cerco <b>${esc(o.nome)}</b> su AnimeClick e leggo tutte le edizioni italiane…</p><p class="small">Ci vogliono pochi secondi.</p>`);
  let r;
  try {
    await (pend['opere/' + opId] || Promise.resolve());
    r = await api('POST', `/api/ac/${encodeURIComponent(opId)}/import`, url ? { url } : {});
    await load(); render();
  } catch (err) {
    if (UI.sh !== job) return;
    job.op = opId;
    $('#shB').innerHTML = `<p class="err">${esc(err.message)}</p><form class="fm" id="fAcImp"><label>Link della scheda su AnimeClick<input name="u" inputmode="url" autocomplete="off" value="${esc(url || o.animeclick || '')}" placeholder="https://www.animeclick.it/manga/…"></label><button class="btn pri">Carica</button></form><p class="small">Cerca la serie su animeclick.it, apri la sua scheda e copia l'indirizzo.</p>`;
    return;
  }
  // copertine di tutto quello che ne è senza
  const todo = [];
  for (const e of eds(opId)) {
    if (isItems(e)) { for (const i of e.items || []) if (i.acId && !S.cover[e.id + '_' + i.n]) todo.push(e.id + '_' + i.n); }
    else if (e.ac) for (const n of nums(e)) if (!S.cover[e.id + '_' + n]) todo.push(e.id + '_' + n);
  }
  const what = [r.created.length ? `Create: <b>${r.created.map(esc).join(', ')}</b>.` : '', r.updated.length ? `Aggiornate: ${r.updated.map(esc).join(', ')}.` : '', !r.created.length && !r.updated.length ? 'Le edizioni erano già tutte qui.' : ''].filter(Boolean).join(' ');
  const head = `<p>Trovata <b>${esc(r.title || o.nome)}</b>. ${what}</p>${r.related.length ? `<p class="small">Opere collegate nei volumi speciali: ${r.related.map(esc).join(', ')}.</p>` : ''}`;
  if (UI.sh !== job) return;
  let done = 0, got = 0;
  if (todo.length) {
    $('#shB').innerHTML = `${head}<p>Scarico le copertine: <b id="apr">0 su ${todo.length}</b></p><button class="btn" data-a="astop">Ferma</button>`;
    for (const id of todo) {
      if (UI.sh !== job || job.stop) break;
      try { const c = (await api('POST', `/api/cover/${encodeURIComponent(id)}/ac`, {})).cover; if (c) { S.cover[id] = c; got++; render(); } } catch {}
      done++;
      if (UI.sh === job) $('#apr').textContent = `${done} su ${todo.length}`;
    }
  }
  syncRead(opId, null, false);
  if (UI.sh === job) $('#shB').innerHTML = `${head}${todo.length ? `<p>Copertine scaricate: ${got}${got < todo.length ? ` su ${todo.length} (le altre puoi cercarle dal volume)` : ''}.</p>` : ''}<p class="small">Fonte: AnimeClick.it. Premi di nuovo «Carica da AnimeClick» quando esce qualcosa di nuovo.</p><p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-a="close">Chiudi</button>${r.undo ? '<button class="btn" data-a="acundo">Annulla questo caricamento</button>' : ''}</p>`;
  checkRepair(opId);
}
async function runAuto(onlyGoogle) {
  const e = S.ed[UI.ed];
  const todo = nums(e).filter((n) => !S.cover[e.id + '_' + n]);
  if (!todo.length) { closeSheet(); note('Tutti i volumi hanno già la copertina.'); return; }
  const job = { k: 'auto', stop: false };
  UI.sh = job;
  const useAc = !onlyGoogle && !!e.ac;
  let fa = 0, fg = 0, done = 0;
  openSheet('Cerca copertine', `<p>Cerco la copertina di ${todo.length} volumi che non ce l'hanno${useAc ? ', prima su AnimeClick e poi su Google Books' : ' su Google Books e Open Library'}.</p><p><b id="apr">0 su ${todo.length}</b> · <span id="afd">trovate 0</span></p><button class="btn" data-a="astop">Ferma</button>`);
  for (const n of todo) {
    if (UI.sh !== job || job.stop) break;
    const id = e.id + '_' + n;
    let got = null;
    if (useAc || itemOf(e, n)?.acId || (itemOf(e, n) && S.opere[e.opera]?.animeclick)) { try { got = (await api('POST', `/api/cover/${encodeURIComponent(id)}/ac`, {})).cover; if (got) fa++; } catch {} }
    if (!got) { try { got = (await api('POST', `/api/cover/${encodeURIComponent(id)}/auto`, {})).cover; if (got) fg++; } catch {} }
    if (got) { S.cover[id] = got; render(); }
    done++;
    if (UI.sh !== job) break;
    $('#apr').textContent = `${done} su ${todo.length}`;
    $('#afd').textContent = `trovate ${fa + fg}`;
    await new Promise((r) => setTimeout(r, 200));
  }
  const found = fa + fg;
  if (UI.sh === job) $('#shB').innerHTML = `<p>Fatto: ${found === 1 ? '1 copertina trovata' : found + ' copertine trovate'} su ${done} volumi cercati${useAc ? ` (${fa} da AnimeClick, ${fg} da Google Books)` : ''}.</p>${found < done ? '<p class="small">Per gli altri apri il volume e usa «Cerca copertina» (scegli tu tra i risultati) oppure scatta una foto. Se ne vedi una sbagliata, aprila e cambiala.</p>' : ''}<button class="btn pri" data-a="close">Chiudi</button>`;
}

// ---------- scanner ----------
const ZXING = 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
function loadScript(src) {
  return new Promise((ok, ko) => { if (window.ZXing) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.append(s); });
}
function scan() {
  UI.sh = { k: 'scan' };
  openSheet('Scansiona', '<div class="cam"><video id="vid" playsinline muted autoplay></video></div><p class="small" id="scst">Avvicina il codice a barre finché riempie quasi tutta la larghezza, e tienilo fermo.</p><p><label class="btn pri" style="width:100%">Scatta una foto del codice<input type="file" accept="image/*" capture="environment" id="scanPhoto" hidden></label></p><form class="fm" id="fIsbn"><label>Oppure scrivi il codice (ISBN)<input name="isbn" inputmode="numeric" autocomplete="off" placeholder="978…"></label><button class="btn">Cerca</button></form>');
  startCam();
}
// Lettore ZXing solo per i codici dei libri, con la ricerca più accurata
function zxReader() {
  const Z = window.ZXing, hints = new Map();
  hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A]);
  hints.set(Z.DecodeHintType.TRY_HARDER, true);
  return new Z.BrowserMultiFormatReader(hints, 120);
}
const camCons = { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false };
async function hasNative() { try { return 'BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('ean_13'); } catch { return false; } }
async function startCam() {
  const v = $('#vid'), st = $('#scst');
  if (!navigator.mediaDevices?.getUserMedia) { st.textContent = 'Fotocamera non disponibile qui: scatta una foto del codice o scrivilo.'; return; }
  try {
    if (await hasNative()) {
      const stream = await navigator.mediaDevices.getUserMedia(camCons);
      if (UI.sh?.k !== 'scan') { stream.getTracks().forEach((t) => t.stop()); return; }
      try { await stream.getVideoTracks()[0].applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch {}
      v.srcObject = stream; await v.play();
      const det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'] });
      let alive = true;
      camStop = () => { alive = false; stream.getTracks().forEach((t) => t.stop()); };
      const tick = async () => { if (!alive) return; try { const r = await det.detect(v); if (r[0]?.rawValue) { gotCode(r[0].rawValue); return; } } catch {} setTimeout(tick, 150); };
      tick();
    } else {
      st.textContent = 'Preparo il lettore…';
      await loadScript(ZXING);
      if (UI.sh?.k !== 'scan') return;
      const reader = zxReader();
      camStop = () => reader.reset();
      st.textContent = 'Avvicina il codice a barre finché riempie quasi tutta la larghezza, e tienilo fermo. Se non lo legge, scatta una foto.';
      reader.decodeFromConstraints(camCons, v, (res) => { if (res) gotCode(res.getText()); });
    }
  } catch {
    st.textContent = 'Non riesco ad aprire la fotocamera: controlla il permesso nelle impostazioni del telefono, oppure scatta una foto del codice.';
  }
}
// Foto del codice: più nitida del video, si legge meglio
async function scanPhoto(file) {
  const st = $('#scst');
  if (camStop) { try { camStop(); } catch {} camStop = null; }
  if (st) st.textContent = 'Leggo il codice nella foto…';
  try {
    const url = URL.createObjectURL(file);
    const im = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
    const tries = [];
    for (const max of [1600, 1000, 2400]) {
      const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      tries.push(c);
    }
    URL.revokeObjectURL(url);
    let code = null;
    if (await hasNative()) {
      for (const c of tries) { const r = await new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'] }).detect(c); if (r[0]?.rawValue) { code = r[0].rawValue; break; } }
    }
    if (!code) {
      await loadScript(ZXING);
      const reader = zxReader();
      for (const c of tries) { try { code = (await reader.decodeFromImageUrl(c.toDataURL('image/jpeg', 0.92))).getText(); break; } catch {} }
    }
    if (code) { gotCode(code); return; }
    if (st) st.textContent = 'Non riesco a leggere il codice nella foto: avvicinati di più (il codice deve essere grande e nitido) e riprova, oppure scrivi le cifre qui sotto.';
  } catch {
    if (st) st.textContent = 'Non riesco ad aprire la foto: riprova o scrivi le cifre qui sotto.';
  }
}
function gotCode(code) {
  if (camStop) { try { camStop(); } catch {} camStop = null; }
  try { navigator.vibrate?.(60); } catch {}
  handleIsbn(code);
}

const guessNum = (t) => { const m = /(?:vol(?:ume)?\.?|n\.|nr\.?|#)\s*(\d{1,4})/i.exec(t || '') || /(\d{1,4})\s*$/.exec(t || ''); return m ? +m[1] : ''; };
function guessOp(info) { const t = (info.title || '').toLowerCase(); return (opsSorted().find((o) => t.includes(String(o.nome).toLowerCase())) || S.opere[UI.op] || opsSorted()[0])?.id || ''; }
function guessEd(op, info) {
  const es = eds(op), t = (info.title || '').toLowerCase(), p = (info.publisher || '').toLowerCase();
  const pub = (e) => e.editore && p && p.includes(e.editore.toLowerCase().split(/[\s(·]/)[0]);
  return (es.find((e) => /variant|limited/.test(t) && isVar(e)) || es.find((e) => /new edition/.test(t) && /new edition/i.test(e.nome)) || es.find((e) => e.tipo === 'regolare' && pub(e) && !/new edition/i.test(e.nome)) || es.find((e) => e.tipo === 'regolare') || es[0])?.id || '';
}

async function handleIsbn(raw) {
  const code = String(raw).replace(/[^0-9Xx]/g, '').toUpperCase();
  if (code.length < 8) { note('Codice non valido'); return; }
  index();
  for (const e of Object.values(S.ed)) {
    const n = (e.items || []).find((i) => i.isbn === code)?.n ?? Object.entries(e.isbns || {}).find(([, v]) => v === code)?.[0] ?? Object.values(S.copie).find((c) => c.ed === e.id && c.isbn === code)?.n;
    if (n) {
      UI.tab = 'libreria'; UI.op = e.opera; UI.ed = e.id;
      if (location.hash !== '#libreria') history.replaceState(null, '', '#libreria');
      render(); UI.sh = { k: 'vol', n: +n }; drawVol();
      note(has(e, +n) ? 'Questo volume ce l\'hai già.' : 'Questo volume è nella libreria ma non è segnato come posseduto.');
      return;
    }
  }
  openSheet('Cerco ' + code, '<p class="small">Cerco titolo e copertina nelle banche dati dei libri…</p>');
  let info;
  try { info = await api('GET', '/api/isbn/' + code); } catch (e) { info = { isbn: code, found: false, covers: [] }; note(e.message); }
  UI.sh = { k: 'add', info };
  drawAdd();
}
// Edizioni a elenco (variant, speciali, lingue): si sceglie un elemento che c'è già oppure se ne crea uno nuovo
function addItemFields(e, info) {
  const its = e.items || [], num = guessNum(info.title), tt = nrm(info.title);
  const pre = isVar(e) ? its.find((i) => num !== '' && Number(i.vol) === num) : its.find((i) => i.t && (tt.includes(nrm(i.t)) || nrm(i.t).includes(tt)));
  return `<label>Quale<select name="item" id="adIt">${its.map((i) => `<option value="${+i.n}" ${pre && +pre.n === +i.n ? 'selected' : ''}>${esc(label(e, +i.n))}${has(e, +i.n) ? ' · ce l\'hai' : ''}</option>`).join('')}<option value="__new" ${pre ? '' : 'selected'}>Nuovo elemento…</option></select></label>
  <div id="adNew" class="fm" ${pre ? 'hidden' : ''}>${isVar(e) ? `<label>Volume numero<input name="vol" type="number" inputmode="numeric" min="0" value="${esc(num)}"></label>` : ''}<label>${e.tipo === 'mondo' ? 'Lingua' : isVar(e) ? 'Nome della variant' : 'Titolo'}<input name="t" value="${esc(isVar(e) ? 'Variant' : info.title || '')}"></label></div>`;
}
// Edizione di variant: le copertine delle variant che hai in libreria, si tocca quella in mano
function addVarGrid(e, info) {
  const its = [...(e.items || [])].sort((a, b) => (Number(a.vol) || 0) - (Number(b.vol) || 0) || a.n - b.n);
  const tiles = its.map((i) => { const n = +i.n, own = has(e, n); return `<button type="button" class="cv${own ? '' : ' off'}" data-a="addvar" data-n="${n}" aria-label="${esc(label(e, n))}">${coverHtml(e, n, own ? 'CE L\'HAI' : '')}<span class="num">${esc(label(e, n))}</span></button>`; }).join('');
  return `<input type="hidden" name="item" id="adIt" value="">
  ${its.length ? `<p class="small">Tocca la variant che hai in mano: le collego il codice ${esc(info.isbn)}.</p><div class="grid acvg">${tiles}</div>` : '<p class="small">In questa edizione non ci sono ancora variant.</p>'}
  <button type="button" class="btn pri" data-a="acvar">Non c'è? Cercala su AnimeClick</button>
  <details class="fm"><summary class="small">Aggiungila a mano</summary><div id="adNew" class="fm"><label>Volume numero<input name="vol" type="number" inputmode="numeric" min="0" value="${esc(guessNum(info.title))}"></label><label>Nome della variant<input name="t" value="Variant"></label><button class="btn">Salva</button></div></details>`;
}
function drawAdd(opSel, edSel) {
  const info = UI.sh.info;
  const op = opSel || guessOp(info), ed = edSel || guessEd(op, info), e = S.ed[ed];
  const img = (info.covers || []).map(safeThumb).find(Boolean);
  const head = info.found
    ? `<div class="found">${img ? `<img src="${esc(img)}" alt="" referrerpolicy="no-referrer" data-hide>` : ''}<div><b>${esc(info.title)}</b><p class="small">${esc([info.publisher, info.date].filter(Boolean).join(' · '))}<br>Codice ${esc(info.isbn)}</p></div></div>`
    : `<p>${info.periodical ? 'Questo è un codice da edicola: indica la collana ma non il numero del volume.' : 'Non ho trovato questo codice nelle banche dati dei libri.'} Scegli tu dove metterlo.</p><p class="small">Codice ${esc(info.isbn)}</p>`;
  const items = e && isItems(e);
  openSheet('Aggiungi alla libreria', `${head}<form class="fm" id="fAdd" style="margin-top:12px">
  <label>Serie<select name="op" id="adOp">${opsSorted().map((o) => `<option value="${esc(o.id)}" ${o.id === op ? 'selected' : ''}>${esc(o.nome)}</option>`).join('')}</select></label>
  <button type="button" class="btn" data-a="acfind" data-scan="1">Serie non in libreria? Cercala su AnimeClick</button>
  <label>Edizione<select name="ed" id="adEd">${eds(op).map((x) => `<option value="${esc(x.id)}" ${x.id === ed ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select></label>
  ${items && isVar(e) ? addVarGrid(e, info) : items ? addItemFields(e, info) : `<label>Numero del volume<input name="n" type="number" inputmode="numeric" min="1" required value="${esc(guessNum(info.title))}"></label>`}
  <label class="ck2"><input type="checkbox" name="own" ${UI.sh.own === false ? '' : 'checked'}> Ce l'ho</label>
  ${items && isVar(e) ? '' : `<button class="btn pri">Salva</button>
  ${op ? `<button type="button" class="btn" data-a="acvar">È una variant</button>` : ''}`}</form>${opsSorted().length ? '' : '<p class="err">Prima crea una serie dalla Libreria.</p>'}`);
}
// ======================= catalogo AnimeClick: aggiungi qualsiasi serie =======================
const cleanQ = (t) => String(t || '').replace(/\(.*?\)/g, ' ').replace(/[\s.,:–-]*(?:vol(?:ume)?\.?|n\.|nr\.?|#)?\s*\d{1,4}\s*$/i, '').replace(/\s+/g, ' ').trim();
function acFind(q, fromScan) {
  const info = fromScan && UI.sh?.k === 'add' ? UI.sh.info : null;
  const job = { k: 'acfind', info, q: q ?? (info ? cleanQ(info.title) : '') };
  UI.sh = job;
  openSheet('Aggiungi da AnimeClick', `<form class="fm" id="fAcFind"><label>Titolo della serie<input name="q" value="${esc(job.q)}" autocomplete="off" placeholder="Es. Kaiju No. 8" enterkeyhint="search"></label><button class="btn pri">Cerca</button></form><div id="acRes"></div>${info ? '<p><button class="btn" data-a="acfindback">Indietro</button></p>' : ''}<p class="small">La serie arriva con tutte le edizioni italiane, le variant e i volumi speciali di AnimeClick.it.</p>`);
  if (job.q.length >= 2) acFindRun(job.q);
  else setTimeout(() => document.querySelector('#fAcFind input')?.focus(), 50);
}
async function acFindRun(q) {
  const job = UI.sh;
  if (job?.k !== 'acfind') return;
  q = String(q || '').trim();
  if (q.length < 2) { note('Scrivi almeno 2 lettere'); return; }
  job.q = q;
  $('#acRes').innerHTML = '<p class="small">Cerco su AnimeClick…</p>';
  let res;
  try { res = (await api('GET', '/api/catalogo/cerca?q=' + encodeURIComponent(q))).results; }
  catch (err) { if (UI.sh === job) $('#acRes').innerHTML = `<p class="err">${esc(err.message)}</p>`; return; }
  if (UI.sh !== job) return;
  job.res = res;
  $('#acRes').innerHTML = res.length
    ? `<div class="list" style="margin-top:12px">${res.map((r, k) => `<button class="lr" data-a="acpickw" data-k="${k}"><span class="lt"><b>${esc(r.title)}</b><span class="mut">${r.kind === 'novel' ? 'Romanzo' : 'Manga'}${r.opera && S.opere[r.opera] ? ' · già in libreria' : ''}</span></span></button>`).join('')}</div>`
    : '<p>Nessuna serie trovata su AnimeClick con questo titolo. Prova con il titolo originale o con meno parole.</p>';
}
async function acPickWork(k) {
  const job = UI.sh;
  const r = job?.k === 'acfind' ? job.res?.[k] : null;
  if (!r || job.busy) return;
  let opera = r.opera && S.opere[r.opera] ? r.opera : null, added = null;
  if (!opera) {
    job.busy = true;
    $('#shB').innerHTML = `<p>Aggiungo <b>${esc(r.title)}</b>: carico edizioni, variant e volumi speciali da AnimeClick…</p>`;
    try { added = await api('POST', '/api/catalogo/aggiungi', { url: r.url, title: r.title }); opera = added.opera; await load(); }
    catch (err) { job.busy = false; if (UI.sh === job) $('#shB').innerHTML = `<p class="err">${esc(err.message)}</p><button class="btn" data-a="acfindagain">Indietro</button>`; return; }
  }
  if (UI.sh !== job) return;
  const o = S.opere[opera];
  if (job.info) {
    // dalla scansione: si torna alla scheda «Aggiungi» con la serie nuova scelta
    UI.sh = { k: 'add', info: job.info };
    drawAdd(opera);
  } else {
    closeSheet();
    UI.tab = 'libreria'; UI.op = opera; UI.ed = null; UI.q = ''; UI.find = false;
    if (location.hash !== '#libreria') history.replaceState(null, '', '#libreria');
    render(); scrollTo(0, 0);
  }
  if (added && !added.existing) {
    note(`Aggiunta ${o?.nome || r.title}: ${eds(opera).length} edizioni. Scarico le prime copertine…`);
    bgCovers(opera);
  } else note(`${o?.nome || r.title} è già nella tua libreria.`);
}
// copertine della serie appena aggiunta, in sottofondo: le prime di ogni edizione (il resto con «Cerca copertine»)
async function bgCovers(opera) {
  const todo = [];
  for (const e of eds(opera)) for (const n of nums(e).slice(0, isItems(e) ? 30 : 12)) if (!S.cover[e.id + '_' + n]) todo.push([e, n]);
  for (const [e, n] of todo.slice(0, 60)) {
    const id = e.id + '_' + n;
    try { const r = await api('POST', `/api/cover/${encodeURIComponent(id)}/ac`, {}); if (r.cover) { S.cover[id] = r.cover; if ($('#sheet').hidden) render(); } } catch {}
  }
}
// «È una variant»: tutte le variant della serie su AnimeClick con la copertina; un tocco la aggiunge e le collega il codice
async function acVarPick() {
  const add = UI.sh;
  if (add?.k !== 'add') return;
  const op = $('#adOp')?.value, o = S.opere[op];
  if (!o) { note('Scegli prima la serie'); return; }
  const own = !!document.querySelector('#fAdd input[name=own]')?.checked;
  const job = { k: 'acvar', info: add.info, op, own };
  UI.sh = job;
  openSheet('Variant di ' + o.nome, '<p class="small">Cerco le variant su AnimeClick…</p>');
  let list;
  try { list = (await api('GET', `/api/ac/${encodeURIComponent(op)}/variants?refresh=1`)).variants; }
  catch (err) {
    if (UI.sh !== job) return;
    $('#shB').innerHTML = `<p class="err">${esc(err.message)}</p><p class="small">Apri la serie, tocca Modifica e incolla il link della sua scheda AnimeClick.</p><button class="btn" data-a="acvarback">Indietro</button>`;
    return;
  }
  if (UI.sh !== job) return;
  // quelle già in libreria (stesso volume AnimeClick) restano nella griglia: il tocco aggiunge solo il codice
  const mine = {};
  for (const e of eds(op)) for (const i of e.items || []) if (i.acId) mine[String(i.acId)] = { e, n: +i.n };
  const serie = nrm(o.nome), num = guessNum(add.info.title);
  job.list = list.map((v) => {
    let t = v.prefix;
    if (nrm(t).startsWith(serie)) t = t.slice(String(o.nome).length).replace(/^[\s\-–:]+/, '') || 'Variant';
    const m = mine[String(v.id)];
    return { ...v, tt: t, mine: m, owned: m ? has(m.e, m.n) : false };
  }).sort((a, b) => (num !== '' ? (b.n === num) - (a.n === num) : 0) || a.n - b.n || a.tt.localeCompare(b.tt));
  $('#shB').innerHTML = job.list.length
    ? `<p class="small">Tocca la variant che hai in mano: la aggiungo con la copertina e le collego il codice ${esc(add.info.isbn)}.</p><div class="grid acvg">${job.list.map((v, k) => `<button class="cv${v.owned ? '' : ' off'}" data-a="acvarsel" data-k="${k}" aria-label="${esc(`Vol. ${v.n} · ${v.tt}`)}">${v.mine && S.cover[v.mine.e.id + '_' + v.mine.n] ? coverHtml(v.mine.e, v.mine.n, v.owned ? 'CE L\'HAI' : '') : `<span class="cover"><span class="ph"><small>${esc(v.tt)}</small><b>${v.n}</b></span>${v.img ? `<img src="${esc(v.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" draggable="false" data-hide>` : ''}${v.owned ? '<span class="badge">CE L\'HAI</span>' : ''}</span>`}<span class="num">${esc(`${v.n} · ${v.tt}`)}</span>${v.price ? `<small class="mut">${esc(money(v.price))} €</small>` : ''}</button>`).join('')}</div><p class="small">Fonte: AnimeClick.it</p><button class="btn" data-a="acvarback">Indietro</button>`
    : `<p>Su AnimeClick non ci sono variant di ${esc(o.nome)}.</p><button class="btn" data-a="acvarback">Indietro</button>`;
}
async function acVarSave(k) {
  const job = UI.sh;
  const v = job?.k === 'acvar' ? job.list?.[k] : null;
  if (!v || job.busy) return;
  job.busy = true;
  const op = job.op, code = job.info.isbn;
  let e, n;
  if (v.mine) {
    // già in libreria: le colleghiamo il codice, così la prossima scansione la apre subito
    e = S.ed[v.mine.e.id]; n = v.mine.n;
    await put('edizioni', e.id, { ...e, items: (e.items || []).map((i) => (+i.n === n ? { ...i, isbn: code } : i)) });
  } else {
    e = eds(op).find(isVar);
    if (!e) {
      const id = uid((S.opere[op]?.nome || '') + ' variant');
      const reg = eds(op).find((x) => x.tipo === 'regolare');
      await put('edizioni', id, { opera: op, nome: 'Variant e limited', tipo: 'variant', editore: reg?.editore || '', lingua: 'Italiano', items: [], ordine: eds(op).length + 1 });
      e = S.ed[id];
    }
    n = Math.max(0, ...nums(e)) + 1;
    const items = [...(e.items || []), { n, t: v.tt.slice(0, 120), vol: v.n, acId: String(v.id), ed: e.editore || '', isbn: code }];
    items.sort((a, b) => (Number(a.vol) || 0) - (Number(b.vol) || 0) || a.n - b.n);
    await put('edizioni', e.id, { ...e, items });
  }
  e = S.ed[e.id];
  await setCopy(e, n, 'Regolare', { own: job.own, wish: !job.own, isbn: code });
  closeSheet();
  UI.tab = 'libreria'; UI.op = op; UI.ed = e.id;
  if (location.hash !== '#libreria') history.replaceState(null, '', '#libreria');
  render(); scrollTo(0, 0);
  note(`Aggiunta: ${label(e, n)}`);
  fetchPrices(e);
  const id = e.id + '_' + n;
  if (!S.cover[id]) {
    try { const r = await api('POST', `/api/cover/${encodeURIComponent(id)}/ac`, {}); if (r.cover) { S.cover[id] = r.cover; render(); } } catch {}
  }
}
async function saveAdd(d) {
  const info = UI.sh.info, e = S.ed[d.ed];
  if (!e) { note('Scegli un\'edizione'); return; }
  let n;
  if (isItems(e)) {
    if (d.item && d.item !== '__new') {
      // elemento che c'era già: gli colleghiamo il codice, così la prossima scansione lo apre subito
      n = +d.item;
      put('edizioni', e.id, { ...e, items: (e.items || []).map((i) => (+i.n === n ? { ...i, isbn: info.isbn } : i)) });
    } else {
      const t = String(d.t || '').trim() || (isVar(e) ? 'Variant' : info.title || 'Senza titolo');
      n = Math.max(0, ...nums(e)) + 1;
      put('edizioni', e.id, { ...e, items: [...(e.items || []), { n, t, ed: info.publisher || '', isbn: info.isbn, ...(isVar(e) ? { vol: Math.max(0, Math.round(+d.vol || 0)) } : {}) }] });
    }
  } else {
    n = Math.round(+d.n);
    if (!(n >= 1)) { note('Numero non valido'); return; }
    put('edizioni', e.id, { ...e, usciti: Math.max(n, +e.usciti || 0), isbns: { ...(e.isbns || {}), [n]: info.isbn } });
  }
  await setCopy(S.ed[e.id], n, 'Regolare', { own: !!d.own, wish: !d.own, isbn: info.isbn });
  closeSheet();
  UI.tab = 'libreria'; UI.op = e.opera; UI.ed = e.id;
  if (location.hash !== '#libreria') history.replaceState(null, '', '#libreria');
  render(); scrollTo(0, 0);
  note(`Aggiunto: ${e.nome} · ${label(S.ed[e.id], n)}`);
  const id = e.id + '_' + n;
  if (!S.cover[id] && (info.found || info.lu)) {
    try { const r = await api('POST', `/api/cover/${encodeURIComponent(id)}/fetch`, { isbn: info.isbn }); S.cover[id] = r.cover; render(); }
    catch { note(`Aggiunto: ${e.nome} · ${label(S.ed[e.id], n)}. Copertina non trovata: aprilo e usa «Cerca copertina».`); }
  }
}

// ---------- moduli ----------
const TIPOOPT = Object.entries({ regolare: 'Edizione regolare', edicola: 'Edicola', variant: 'Variant e limited (da AnimeClick)', speciale: 'Speciali, spin-off e artbook', mondo: 'Volumi nel mondo' });
function formEd(e) {
  const x = e || { tipo: 'regolare', colore: '#1d4ed8', lingua: 'Italiano' };
  UI.sh = { k: 'ed', id: e ? e.id : null };
  openSheet(e ? 'Modifica edizione' : 'Nuova edizione', `<form class="fm" id="fEd"><label>Nome<input name="nome" required value="${esc(x.nome || '')}" placeholder="Es. New Edition (bianca)"></label>
  <label>Tipo<select name="tipo">${TIPOOPT.map(([k, v]) => `<option value="${k}" ${x.tipo === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
  <div class="two"><label>Editore<input name="editore" value="${esc(x.editore || '')}"></label><label>Lingua<input name="lingua" value="${esc(x.lingua || '')}"></label></div>
  <div class="two"><label>Volumi usciti<input name="usciti" type="number" inputmode="numeric" min="0" value="${esc(x.usciti ?? '')}"></label><label>Volumi previsti<input name="previsti" type="number" inputmode="numeric" min="0" value="${esc(x.previsti ?? '')}"></label></div>
  <div class="two"><label>Stato<input name="stato" value="${esc(x.stato || '')}" placeholder="In corso, conclusa…"></label><label>Colore<input name="colore" type="color" value="${hex(x.colore)}"></label></div>
  <label>Note<textarea name="note" rows="2">${esc(x.note || '')}</textarea></label>
  <label class="ck2"><input type="checkbox" name="verifica" ${x.verifica ? 'checked' : ''}> Totale da verificare</label>
  <label class="ck2"><input type="checkbox" name="lett" ${x.lett === false ? '' : 'checked'}> Stessi volumi della serie: la lettura vale anche qui</label>
  <p class="small" style="margin-top:-6px">Toglila per le edizioni che raccolgono più volumi in uno o hanno numeri diversi; per artbook e spin-off non conta.</p>
  ${x.ac ? `<label class="ck2"><input type="checkbox" name="unac"> Scollega da AnimeClick («${esc(x.ac)}»)</label>` : ''}
  <button class="btn pri">Salva</button>${e ? `<button type="button" class="btn danger" data-a="deled">${UI.del ? 'Tocca di nuovo: elimina edizione e copie' : 'Elimina edizione'}</button>` : ''}</form>`);
}
function formOp(o) {
  UI.sh = { k: 'op', id: o ? o.id : null };
  const x = o || {};
  openSheet(o ? 'Modifica serie' : 'Nuova serie', `<form class="fm" id="fOp"><label>Titolo<input name="nome" required value="${esc(x.nome || '')}"></label><label>Autore<input name="autore" value="${esc(x.autore || '')}"></label>
  <div class="two"><label>Volumi in Giappone<input name="jp" type="number" inputmode="numeric" min="0" value="${esc(x.jp ?? '')}"></label><label>Stato in Giappone<input name="jpStato" value="${esc(x.jpStato || '')}"></label></div>
  <label>Link AnimeClick (per copertine e totali)<input name="animeclick" inputmode="url" autocomplete="off" value="${esc(x.animeclick || '')}" placeholder="https://www.animeclick.it/manga/…"></label>
  <label>Note<textarea name="note" rows="2">${esc(x.note || '')}</textarea></label><button class="btn pri">Salva</button>${o ? `<button type="button" class="btn danger" data-a="delop">${UI.del ? 'Tocca di nuovo: elimina serie, edizioni e copie' : 'Elimina serie'}</button>` : ''}</form>`);
}
function formItem(e, vol) {
  if (isWorld(e)) {
    UI.sh = { k: 'item' };
    openSheet('Aggiungi lingua', `<form class="fm" id="fIt"><div class="two"><label>Dal volume<input name="vol" type="number" inputmode="numeric" min="1" required value="${esc(vol || '')}"></label><label>Al volume<input name="volA" type="number" inputmode="numeric" min="1" placeholder="se è un 2 o 3 in 1"></label></div><label>Lingua<input name="t" required placeholder="Es. Tedesco" list="lingueL"></label><label>Paese<input name="paese" placeholder="Lo propongo dalla lingua" list="paesiL"></label><div class="two"><label>Editore<input name="ed"></label><label>ISBN<input name="isbn" inputmode="numeric"></label></div><label class="ck2"><input type="checkbox" name="own" checked> Ce l'ho</label><button class="btn pri">Aggiungi</button><datalist id="lingueL">${Object.keys(LINGUE).map((l) => `<option value="${l[0].toUpperCase() + l.slice(1)}">`).join('')}</datalist><datalist id="paesiL">${Object.keys(PAESI).map((p) => `<option value="${esc(p)}">`).join('')}</datalist></form>`);
    return;
  }
  UI.sh = { k: 'item' };
  openSheet(e.tipo === 'mondo' ? 'Aggiungi lingua' : isVar(e) ? 'Aggiungi variant' : 'Aggiungi volume', `<form class="fm" id="fIt">${isVar(e) ? '<label>Volume numero<input name="vol" type="number" inputmode="numeric" min="0" required></label>' : ''}<label>${e.tipo === 'mondo' ? 'Lingua' : isVar(e) ? 'Nome della variant' : 'Titolo'}<input name="t" required placeholder="${e.tipo === 'mondo' ? 'Es. Tedesco' : isVar(e) ? 'Es. Variant Edition' : 'Es. Color Walk 1'}"></label><div class="two"><label>Editore<input name="ed"></label><label>ISBN<input name="isbn" inputmode="numeric"></label></div>${e.tipo === 'speciale' ? '<div class="two"><label>Volume n. (se in più parti)<input name="nv" type="number" inputmode="numeric" min="1"></label><label>Volumi in tutto<input name="nt" type="number" inputmode="numeric" min="1"></label></div>' : ''}<label class="ck2"><input type="checkbox" name="own" checked> Ce l'ho</label><button class="btn pri">Aggiungi</button></form>`);
}
function formPw() {
  UI.sh = { k: 'pw' };
  openSheet('Cambia password', '<form class="fm" id="fPw"><label>Password attuale<input name="current" type="password" required autocomplete="current-password"></label><label>Nuova password<input name="new" type="password" required autocomplete="new-password"></label><p class="small">Almeno 10 caratteri, con lettere e numeri.</p><button class="btn pri">Salva</button></form>');
}

const num = (v) => (v === '' || v == null ? null : Math.max(0, Math.round(+v)) || 0);
function shrink(file, max = 1400, q = 0.88) {
  return new Promise((ok, ko) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)); const cv = document.createElement('canvas'); cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); ok(cv.toDataURL('image/jpeg', q)); };
    im.onerror = () => { URL.revokeObjectURL(u); ko(); };
    im.src = u;
  });
}

// ---------- export ----------
function csv() {
  const q = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const L = [['Serie', 'Edizione', 'Numero', 'Titolo', 'Versione', 'Posseduto', 'Copie', 'Wishlist', 'Listino', 'Acquisto', 'Valore', 'Data acquisto', 'Letto', 'ISBN', 'Note'].map(q).join(';')];
  for (const c of Object.values(S.copie)) {
    if (!c.own && !c.wish) continue;
    const e = S.ed[c.ed] || {}, o = S.opere[e.opera] || {}, it = S.ed[c.ed] ? itemOf(e, c.n) : null;
    L.push([o.nome, e.nome, c.n, it ? it.t : '', c.v, c.own ? 'Sì' : 'No', c.own ? qty(c) : '', c.wish ? 'Sì' : 'No', listOf(c) ? String(listOf(c)).replace('.', ',') : '', c.prezzo ? String(c.prezzo).replace('.', ',') : '', c.valore ? String(c.valore).replace('.', ',') : '', c.data, (S.ed[c.ed] ? isRead(S.ed[c.ed], c.n) : c.letto) ? 'Sì' : 'No', c.isbn, c.note].map(q).join(';'));
  }
  return '﻿' + L.join('\r\n');
}
function downloadText(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ======================= eventi =======================
function fromHash() {
  const h = location.hash.slice(1);
  UI.tab = ['libreria', 'mancanti', 'wishlist', 'statistiche', 'impostazioni'].includes(h) ? h : 'libreria';
  render();
}
addEventListener('hashchange', () => { fromHash(); scrollTo(0, 0); });
$('#q').addEventListener('input', (e) => { UI.q = e.target.value; render(); });
$('#sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') closeSheet(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && loaded) refresh(); });
document.addEventListener('error', (e) => { if (e.target?.matches?.('img[data-hide]')) e.target.remove(); }, true);

document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-a]');
  if (!b) return;
  const a = b.dataset.a, e = S.ed[UI.ed];
  switch (a) {
    case 'retry': boot(); break;
    case 'op': saveScroll(); UI.op = b.dataset.id; UI.ed = null; render(); scrollTo(0, 0); syncRead(UI.op); checkRepair(UI.op); break;
    case 'ed': saveScroll(); UI.ed = b.dataset.id; render(); scrollTo(0, 0); fetchPrices(S.ed[UI.ed]); mergeDupes(S.ed[UI.ed]); break;
    case 'goed': { const x = S.ed[b.dataset.id]; if (!x) break; UI.op = x.opera; UI.ed = x.id; if (location.hash !== '#libreria') location.hash = '#libreria'; else render(); scrollTo(0, 0); if (b.dataset.n) { UI.sh = { k: 'vol', n: +b.dataset.n }; drawVol(); } break; }
    case 'back': goBack(); break;
    case 'lay': UI.lay = b.dataset.v === 'list' ? 'list' : 'grid'; ls.set('lay', UI.lay); render(); break;
    case 'find': UI.find = !UI.find; if (!UI.find) UI.q = ''; $('#q').value = UI.q; render(); if (UI.find) $('#q').focus(); break;
    case 'rap': UI.rap = !UI.rap; render(); break;
    case 'vol': {
      const n = +b.dataset.n;
      if (b.dataset.id && b.dataset.id !== UI.ed) break;
      if (UI.rap) { const c = S.copie[cid(e.id, n, 'Regolare')]; setCopy(e, n, 'Regolare', { own: !(c && c.own) }); }
      else { UI.sh = { k: 'vol', n }; UI.del = false; drawVol(); }
      break;
    }
    case 'plus1': put('edizioni', e.id, { ...e, usciti: (+e.usciti || 0) + 1 }); break;
    case 'edit-ed': UI.del = false; formEd(e); break;
    case 'new-ed': UI.del = false; formEd(null); break;
    case 'edit-op': UI.del = false; formOp(S.opere[UI.op]); break;
    case 'new-op': formOp(null); break;
    case 'acimport': acImport(UI.op); break;
    case 'repair': drawRepair(S.opere[UI.op]); break;
    case 'repgo': {
      const id = UI.sh?.op, items = [...document.querySelectorAll('input[name=rpi]:checked')].map((x) => x.value), editions = [...document.querySelectorAll('input[name=rpe]:checked')].map((x) => x.value);
      if (!items.length && !editions.length) { note('Non hai spuntato niente'); break; }
      try { const r = await api('POST', `/api/ac/${encodeURIComponent(id)}/repair`, { items, editions }); await load(); delete REP[id]; closeSheet(); render(); checkRepair(id); note(`Fatto: tolti ${r.volumi} volumi${r.edizioni ? ` e ${r.edizioni} edizioni` : ''}.`); }
      catch (err) { note(err.message); }
      break;
    }
    case 'acundo': {
      if (!UI.undoAsk) { UI.undoAsk = true; b.textContent = 'Tocca di nuovo per annullare'; render(); setTimeout(() => { UI.undoAsk = false; render(); }, 5000); break; }
      if (!$('#sheet').hidden) closeSheet();
      UI.undoAsk = false;
      try { const r = await api('POST', `/api/ac/${encodeURIComponent(UI.op)}/undo`, {}); await load(); delete REP[UI.op]; render(); checkRepair(UI.op); note(`Annullato: ${r.ripristinate} sezioni rimesse com'erano${r.tolte ? `, ${r.tolte} edizioni nuove tolte` : ''}.`); }
      catch (err) { note(err.message); }
      break;
    }
    case 'cap1': { const o = S.opere[UI.op], q = readPos(o);
      if (q.vol && !q.cap && !Object.keys(o.capvol || {}).length) { readForm(o); note('Scrivi l\'ultimo capitolo letto: i capitoli dei volumi non li conosco ancora.'); break; }
      if (await capStep(o, 1) !== false) note(`Cap. ${readPos(S.opere[UI.op]).cap} segnato come letto.`); break; }
    case 'capm1': await capStep(S.opere[UI.op], -1); break;
    case 'mpread': { const o = S.opere[UI.op], n = +b.dataset.n || 0; if (n && readPos(o).cap >= n) break; if (await capStep(o, 1) === false) break; note(`Cap. ${readPos(S.opere[UI.op]).cap} segnato come letto: se non lo leggi, tocca −1.`); break; }
    case 'readset': readForm(S.opere[UI.op]); break;
    case 'linkask': linkForm(S.opere[UI.op], b.dataset.k); break;
    case 'rsync': syncRead(UI.sh?.op || UI.op, null, true); break;
    case 'add-item': formItem(e); break;
    case 'close': closeSheet(); break;
    case 'scan': scan(); break;
    case 'cfind': findCover(); break;
    case 'autocv': autoCovers(); break;
    case 'autogo': runAuto(true); break;
    case 'aclinkedit': { const o = S.opere[e.opera]; UI.sh = { k: 'aclink' }; openSheet('Link AnimeClick', `<form class="fm" id="fAcLink"><label>Link AnimeClick di ${esc(o.nome)}<input name="u" inputmode="url" autocomplete="off" value="${esc(o.animeclick || '')}"></label><button class="btn pri">Salva e continua</button></form>`); break; }
    case 'acuse': {
      const v = document.querySelector('input[name=acg]:checked')?.value;
      if (!v) { note('Scegli una delle edizioni'); break; }
      const g = (UI.sh.groups || []).find((x) => x.prefix === v);
      const upd = { ...e, ac: v };
      if (g && g.max && !isItems(e) && g.max > (+e.usciti || 0)) { upd.usciti = g.max; note(`Su AnimeClick risultano ${g.max} volumi: totale aggiornato.`); }
      await put('edizioni', e.id, upd);
      runAuto();
      break;
    }
    case 'astop': if (UI.sh?.k === 'auto' || UI.sh?.k === 'acimp') UI.sh.stop = true; b.textContent = 'Mi fermo…'; break;
    case 'backvol': UI.sh = { k: 'vol', n: UI.sh.n }; drawVol(); break;
    case 'pick': {
      const n = UI.sh.n, id = e.id + '_' + n;
      b.disabled = true; note('Salvo la copertina…');
      try { const r = await api('POST', `/api/cover/${encodeURIComponent(id)}/fetch`, { url: b.dataset.u }); S.cover[id] = r.cover; note(''); render(); UI.sh = { k: 'vol', n: +n }; drawVol(); }
      catch (err) { b.disabled = false; note(err.message); }
      break;
    }
    case 'addver': { const v = $('#nv').value.trim(); if (!v) break; if (slug(v) === 'regolare') { note("La versione regolare c'è già."); break; } await setCopy(e, UI.sh.n, v, { own: true }); drawVol(); break; }
    case 'delver': { const v = b.closest('[data-v]').dataset.v; await del('copie', cid(e.id, UI.sh.n, v)); drawVol(); break; }
    case 'nofoto': { const id = e.id + '_' + UI.sh.n; try { await api('DELETE', `/api/cover/${encodeURIComponent(id)}`); delete S.cover[id]; render(); drawVol(); } catch (err) { note(err.message); } break; }
    case 'delitem': {
      if (!UI.del) { UI.del = true; drawVol(); break; }
      const n = UI.sh.n; closeSheet();
      for (const c of at(e, n)) await del('copie', c.id);
      const cvid = e.id + '_' + n;
      if (S.cover[cvid]) { delete S.cover[cvid]; api('DELETE', `/api/cover/${encodeURIComponent(cvid)}`).catch(() => {}); }
      put('edizioni', e.id, { ...e, items: (e.items || []).filter((i) => +i.n !== n) });
      break;
    }
    case 'deled': { if (!UI.del) { UI.del = true; formEd(e); break; } closeSheet(); const id = e.id; UI.ed = null; del('edizioni', id); break; }
    case 'delop': { if (!UI.del) { UI.del = true; formOp(S.opere[UI.op]); break; } closeSheet(); const id = UI.op; UI.op = null; UI.ed = null; del('opere', id); break; }
    case 'xcsv': downloadText(`MyManga-${new Date().toLocaleDateString('sv-SE')}.csv`, csv(), 'text/csv'); break;
    case 'restore': {
      b.disabled = true;
      try { await api('POST', '/api/backup/restore', { confirm: 'RIPRISTINA', data: UI.imp }); UI.imp = null; closeSheet(); await load(); UI.op = null; UI.ed = null; render(); note('Backup ripristinato.'); }
      catch (err) { b.disabled = false; note(err.message); }
      break;
    }
    case 'pw': formPw(); break;
    case 'news': showNews(); break;
    case 'varsync': varSync(); break;
    case 'acupd': acUpdate(e); break;
    case 'acadd': acAddPicked(e); break;
    case 'acvar': acVarPick(); break;
    case 'acfind': acFind(b.dataset.q, !!b.dataset.scan); break;
    case 'acpickw': acPickWork(+b.dataset.k); break;
    case 'acfindagain': { const j = UI.sh; if (j?.k === 'acfind') { if (j.info) UI.sh = { k: 'add', info: j.info }; acFind(j.q, !!j.info); } break; }
    case 'acfindback': { const j = UI.sh; if (j?.k === 'acfind' && j.info) { UI.sh = { k: 'add', info: j.info }; drawAdd(); } break; }
    case 'addvar': { const f = $('#fAdd'); if (!f) break; $('#adIt').value = b.dataset.n; saveAdd(Object.fromEntries(new FormData(f))); break; }
    case 'acvarsel': acVarSave(+b.dataset.k); break;
    case 'acvarback': { const j = UI.sh; if (j?.k === 'acvar') { UI.sh = { k: 'add', info: j.info, own: j.own }; drawAdd(j.op); } break; }
    case 'itdel': {
      const n = +b.dataset.n, back = UI.sh?.back;
      if (UI.delN !== n) { UI.delN = n; reopenBack(back); break; }
      UI.delN = null;
      for (const c of at(e, n)) await del('copie', c.id);
      const cvid = e.id + '_' + n;
      if (S.cover[cvid]) { delete S.cover[cvid]; api('DELETE', `/api/cover/${encodeURIComponent(cvid)}`).catch(() => {}); }
      const it = itemOf(e, n);
      await put('edizioni', e.id, { ...e, items: (e.items || []).filter((i) => +i.n !== n), exclude: it?.acId ? [...new Set([...(e.exclude || []), String(it.acId)])] : e.exclude || [] });
      note('Eliminato. AnimeClick non lo riproporrà.');
      if (back && (back.k === 'grp' ? itemGroups(S.ed[e.id]).some((x) => x.key === back.key && x.list.length) : (S.ed[e.id].items || []).some((i) => itemVol(e, i) === back.vol))) reopenBack(back); else closeSheet();
      break;
    }
    case 'varvol': drawVarVol(+b.dataset.vol); break;
    case 'itacp': drawItaCopies(+b.dataset.vol); break;
    case 'sq': { const i = document.querySelector('#fSearch input[name=q]'); if (i) i.value = b.dataset.q; doSearch(b.dataset.q); break; }
    case 'wlang': drawLang(+b.dataset.vol, b.dataset.k); break;
    case 'wcat': b.disabled = true; await worldAddCat(e); break;
    case 'itaed': closeSheet(); saveScroll(); UI.ed = b.dataset.id; render(); scrollTo(0, 0); break;
    case 'wadd': formItem(e, +b.dataset.vol); break;
    case 'grp': drawGroup(b.dataset.key); break;
    case 'varopen': UI.sh = { k: 'vol', n: +b.dataset.n, backList: UI.sh?.back }; UI.del = false; drawVol(); break;
    case 'vartog': { const n = +b.dataset.n, c = S.copie[cid(e.id, n, 'Regolare')], back = UI.sh.back; await setCopy(e, n, 'Regolare', { own: !(c && c.own) }); reopenBack(back); break; }
    case 'backvar': reopenBack(UI.sh.backList); break;
    case 'move': {
      const n = UI.sh.n, sel = $('#mvTo').value;
      if (!sel) { note('Scegli dove spostarlo'); break; }
      let to = S.ed[sel];
      if (sel === '__new') {
        const nome = $('#mvNew').value.trim();
        if (!nome) { note('Scrivi il nome della nuova edizione'); $('#mvNew').focus(); break; }
        const id = uid((S.opere[e.opera]?.nome || '') + ' ' + nome);
        await put('edizioni', id, { opera: e.opera, nome, tipo: 'speciale', editore: '', lingua: e.lingua || 'Italiano', items: [], ordine: eds(e.opera).length + 1 });
        to = S.ed[id];
      }
      const back = UI.sh.backList;
      closeSheet();
      await moveItem(e, n, to);
      note(`Spostato in «${to.nome}»`);
      reopenBack(back);
      break;
    }
    case 'exclude': { const back = UI.sh.backList, n = UI.sh.n; closeSheet(); await excludeItem(e, n); note('Tolto dalle variant: non verrà più aggiunto'); reopenBack(back); break; }
    case 'account': showAccount(); break;
    case 'logout': try { await api('POST', '/api/logout'); } catch {} location.hash = ''; showAuth(false); break;
  }
});

document.addEventListener('change', async (ev) => {
  const t = ev.target;
  if (t.id === 'imp') {
    const f = t.files && t.files[0]; t.value = '';
    if (!f) return;
    try {
      const b = JSON.parse(await f.text());
      if (b.app !== 'MyManga' || !Array.isArray(b.opere) || !Array.isArray(b.edizioni) || !Array.isArray(b.copie)) throw 0;
      UI.imp = b;
      openSheet('Ripristina backup', `<p>Il file contiene ${b.opere.length} serie, ${b.edizioni.length} edizioni, ${b.copie.length} copie e ${(b.cover || []).length} copertine.</p><p><b>La libreria attuale verrà sostituita</b> da quella del file. Il tuo accesso resta lo stesso.</p><button class="btn pri" data-a="restore">Ripristina</button>`);
    } catch { note('Questo file non è un backup di MyManga.'); }
    return;
  }
  if (t.id === 'scanPhoto') { const f = t.files && t.files[0]; t.value = ''; if (f) scanPhoto(f); return; }
  if (t.id === 'adIt') { $('#adNew').hidden = t.value !== '__new'; return; }
  if (t.id === 'mvTo') { $('#mvNewL').hidden = t.value !== '__new'; return; }
  if (t.id === 'adOp' && UI.sh?.k === 'add') { drawAdd(t.value, guessEd(t.value, UI.sh.info)); return; }
  if (t.id === 'adEd' && UI.sh?.k === 'add') { drawAdd($('#adOp').value, t.value); return; }
  const e = S.ed[UI.ed];
  if (!e || UI.sh?.k !== 'vol') return;
  const n = UI.sh.n;
  if (t.dataset.cv) {
    const file = t.files && t.files[0];
    if (!file) return;
    const id = e.id + '_' + n;
    let cut;
    try { cut = await scanDialog(file, { title: 'Ritaglia la copertina', found: 'Ho trovato la copertina: sposta gli angoli se serve', manual: 'Sposta i 4 angoli sugli angoli della copertina', enhance: false, maxSide: 1400, quality: 0.9, name: 'copertina', maxSrc: 3400 }); }
    catch (err) { note(err?.message || 'Non riesco a leggere questa immagine.'); return; }
    if (!cut) return;
    note('Salvo la copertina…');
    try { const d = await shrink(cut); const r = await api('PUT', `/api/cover/${encodeURIComponent(id)}`, { data: d }); S.cover[id] = r.cover; note(''); render(); drawVol(); }
    catch (err) { note(err?.message || 'Non riesco a leggere questa immagine.'); }
    return;
  }
  if (t.dataset.rv) { await markVol(S.opere[e.opera], +t.dataset.rv, t.checked); drawVol(); return; }
  if (t.dataset.isbnvol) {
    const v = t.value.replace(/[^0-9Xx]/g, '').toUpperCase(), isb = { ...(e.isbns || {}) };
    if (v) isb[n] = v; else delete isb[n];
    put('edizioni', e.id, { ...e, isbns: isb });
    return;
  }
  if (t.dataset.i === 'volA' && isWorld(e)) {
    const a = Math.round(+t.value || 0);
    await put('edizioni', e.id, { ...e, items: (e.items || []).map((i) => (+i.n === n ? { ...i, volA: a > itemVol(e, i) ? Math.min(a, itemVol(e, i) + 30) : undefined } : i)) });
    drawVol();
    return;
  }
  if (t.dataset.i === 'vol' && byVol(e)) {
    const v = Math.max(isWorld(e) ? 1 : 0, Math.round(+t.value || 0));
    await put('edizioni', e.id, { ...e, items: (e.items || []).map((i) => (+i.n === n ? { ...i, vol: v } : i)) });
    if (UI.sh?.backList?.k === 'varvol') UI.sh.backList = { ...UI.sh.backList, vol: v };
    drawVol();
    return;
  }
  if (t.dataset.i === 'nv' || t.dataset.i === 'nt') {
    const k = t.dataset.i, v = Math.max(0, Math.min(k === 'nv' ? 999 : 99, Math.round(+t.value || 0))) || null;
    let items = (e.items || []).map((i) => (+i.n === n ? { ...i, [k]: v, ...(k === 'nv' && v ? { t: baseTitle(i.t) } : {}) } : i));
    items = withSiblings(items, items.find((i) => +i.n === n));
    await put('edizioni', e.id, { ...e, items });
    drawVol();
    return;
  }
  if (t.dataset.i) {
    put('edizioni', e.id, { ...e, items: (e.items || []).map((i) => (+i.n === n ? { ...i, [t.dataset.i]: t.value.trim() } : i)) });
    $('#shT').textContent = e.nome + ' · ' + label(S.ed[e.id], n);
    return;
  }
  const sec = t.closest('#shB [data-v]'), f = t.dataset.f;
  if (!sec || !f) return;
  const v = sec.dataset.v;
  if (f === 'own' || f === 'wish' || f === 'letto') { await setCopy(e, n, v, { [f]: t.checked }); drawVol(); return; }
  if (f === 'q') { const k = Math.min(99, Math.max(1, Math.floor(+t.value || 1))); t.value = k; await setCopy(e, n, v, { q: k > 1 ? k : null }); render(); return; }
  const isMoney = f === 'prezzo' || f === 'listino' || f === 'valore';
  const val = isMoney ? parseMoney(t.value) : t.value.trim();
  if (isMoney) t.value = money(val);
  setCopy(e, n, v, { [f]: val, ...(f === 'valore' ? { valoreAgg: val == null ? null : new Date().toISOString().slice(0, 10) } : {}) });
});

document.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.target, d = Object.fromEntries(new FormData(f));
  if (f.id === 'fAuth') {
    const err = $('#aErr'); err.textContent = '';
    try { await api('POST', f.dataset.setup === '1' ? '/api/setup' : '/api/login', d); await boot(); }
    catch (e) { err.textContent = e.message; }
    return;
  }
  if (f.id === 'fPw') { try { await api('POST', '/api/me/password', d); closeSheet(); note('Password cambiata.'); } catch (e) { note(e.message); } return; }
  if (f.id === 'fSearch') { doSearch(d.q); return; }
  if (f.id === 'fAcLink') {
    const m = /^https?:\/\/(?:www\.)?animeclick\.it\/manga\/\d+/.exec(String(d.u || '').trim());
    if (!m) { note('Serve il link della scheda della serie: https://www.animeclick.it/manga/…'); return; }
    const e = S.ed[UI.ed], o = S.opere[e.opera];
    await put('opere', o.id, { ...o, animeclick: String(d.u).trim() });
    acMap(true);
    return;
  }
  if (f.id === 'fIsbn') { if (camStop) { try { camStop(); } catch {} camStop = null; } handleIsbn(d.isbn); return; }
  if (f.id === 'fAcFind') { acFindRun(d.q); return; }
  if (f.id === 'fAdd') { saveAdd(d); return; }
  if (f.id === 'fOp') {
    const old = UI.sh.id ? S.opere[UI.sh.id] : null, id = old ? old.id : uid(d.nome);
    put('opere', id, { ...(old || { ordine: Object.keys(S.opere).length + 1 }), nome: d.nome.trim(), autore: d.autore.trim(), jp: num(d.jp), jpStato: d.jpStato.trim(), note: d.note.trim(), animeclick: /^https?:\/\/(?:www\.)?animeclick\.it\/manga\/\d+/.test(d.animeclick.trim()) ? d.animeclick.trim() : '' });
    closeSheet(); UI.op = id; UI.ed = null; render(); scrollTo(0, 0);
    if (!old) acImport(id);
  }
  if (f.id === 'fLink') {
    const o = S.opere[UI.sh.op], u = String(d.u || '').trim();
    if (u && !/^https?:\/\//i.test(u)) { note('Serve un link che inizia con https://'); return; }
    if (UI.sh.lk === 'it') {
      const t = capTemplate(u);
      await put('opere', o.id, { ...o, itLink: t });
      closeSheet(); render();
      note(!t ? 'Link italiano tolto.' : t.includes('{cap}') ? 'Fatto: il pulsante Italiano apre il capitolo da leggere.' : 'Salvato: il link non contiene il numero del capitolo, aprirà sempre quella pagina.');
    } else {
      if (u && !/mangaplus\.shueisha\.co\.jp\/titles\/\d+|^\d+$/.test(u)) { note('Serve il link della serie: https://mangaplus.shueisha.co.jp/titles/…'); return; }
      closeSheet(); syncRead(o.id, { mp: u }, true);
    }
    return;
  }
  if (f.id === 'fRead') {
    const o = S.opere[UI.sh.op];
    const capN = Math.max(0, Math.round(+d.cap || 0)), volN = Math.max(0, Math.round(+d.vol || 0)), p = readPos(o);
    if (capN > capMax(o) && capN !== p.cap) { note(`Il capitolo ${capN} non è ancora uscito: l'ultimo è il ${o.capUltimo}.`); return; }
    // conta il campo che hai cambiato: il capitolo, oppure il volume (che porta con sé il suo ultimo capitolo)
    const cv = o.capvol || {};
    let read = { cap: p.cap, vol: +o.read?.vol || 0 };
    if (capN !== p.cap) read = { cap: capN, vol: volN !== p.vol ? volN : Object.keys(cv).length ? 0 : Math.min(read.vol, p.vol) };
    else if (volN !== p.vol) read = { vol: volN, cap: cv[volN] ? cv[volN][1] : volN < p.vol || p.cap < volN ? 0 : p.cap };
    const mp = String(d.mp || '').trim(), wiki = String(d.wiki || '').trim();
    const changed = mp !== (o.mp || '') || wiki !== (o.wiki || '');
    const it = String(d.it || '').trim();
    await setRead(it !== itLinkOf(o) ? { ...o, itLink: it } : o, read);
    closeSheet();
    if (changed) syncRead(o.id, { ...(mp !== (o.mp || '') ? { mp } : {}), wiki }, true);
    return;
  }
  if (f.id === 'fAcImp') {
    if (!/^https?:\/\/(?:www\.)?animeclick\.it\/(manga|novel)\/\d+/.test(String(d.u || '').trim())) { note('Serve il link della scheda: https://www.animeclick.it/manga/…'); return; }
    acImport(UI.sh.op, String(d.u).trim());
  }
  if (f.id === 'fEd') {
    const old = UI.sh.id ? S.ed[UI.sh.id] : null, id = old ? old.id : uid((S.opere[UI.op]?.nome || '') + ' ' + d.nome);
    put('edizioni', id, { ...(old || { opera: UI.op, ordine: eds(UI.op).length + 1, items: [] }), nome: d.nome.trim(), tipo: d.tipo, editore: d.editore.trim(), lingua: d.lingua.trim(), usciti: num(d.usciti), previsti: num(d.previsti), stato: d.stato.trim(), colore: hex(d.colore), note: d.note.trim(), verifica: !!d.verifica, lett: d.lett ? undefined : false, ac: d.unac ? '' : (old?.ac || '') });
    closeSheet(); UI.ed = id; render();
  }
  if (f.id === 'fIt') {
    const e = S.ed[UI.ed], n = Math.max(0, ...nums(e)) + 1;
    const nv = Math.max(0, Math.round(+d.nv || 0)) || null, nt = Math.max(0, Math.round(+d.nt || 0)) || null;
    const it = { n, t: nv ? baseTitle(d.t.trim()) : d.t.trim(), ed: d.ed.trim(), isbn: d.isbn.replace(/[^0-9Xx]/g, ''), ...(byVol(e) ? { vol: Math.max(isWorld(e) ? 1 : 0, Math.round(+d.vol || 0)) } : {}), ...(nv ? { nv } : {}), ...(nt ? { nt } : {}) };
    if (isWorld(e)) { const pa = String(d.paese || '').trim() || paeseOf(it); if (pa) it.paese = pa; const a = Math.round(+d.volA || 0); if (a > it.vol) it.volA = Math.min(a, it.vol + 30); }
    const items = [...(e.items || []), it];
    put('edizioni', e.id, { ...e, items: withSiblings(items, it) });
    if (d.own) setCopy(S.ed[e.id], n, 'Regolare', { own: true });
    closeSheet();
  }
});

// Versione nuova pubblicata? Scarica di nuovo i file dell'app (aggiornando la cache del telefono) e ricarica.
async function updateApp() {
  try {
    const t = await (await fetch('/app.js', { cache: 'reload' })).text();
    const v = /version:\s*'([^']+)'/.exec(t)?.[1];
    if (!v || v === APP_VERSION) return false;
    await Promise.all(['/', '/index.html', '/app.css', '/scan.js', '/sw.js'].map((u) => fetch(u, { cache: 'reload' }).catch(() => {})));
    ls.set('upd', v);
    location.reload();
    return true;
  } catch { return false; }
}
// quando torni all'app dopo un po', controlla se nel frattempo è uscita una versione nuova
{
  let hidAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hidAt = Date.now(); return; }
    if (hidAt && Date.now() - hidAt > 60e3 && $('#sheet').hidden) updateApp();
  });
}
function goBack() { if (UI.ed) UI.ed = null; else if (UI.op) UI.op = null; else return false; render(); restoreScroll(); return true; }
// Trascina dal bordo sinistro verso destra per tornare indietro
{
  const ind = document.createElement('div');
  ind.id = 'swb';
  ind.innerHTML = ICON.back;
  document.body.append(ind);
  let sx = null, sy = 0, dx = 0, on = false;
  const reset = () => { sx = null; dx = 0; on = false; ind.style.opacity = 0; ind.style.transform = ''; $('#view').style.transform = ''; $('#view').style.transition = ''; };
  addEventListener('touchstart', (ev) => {
    const t = ev.touches[0];
    sx = t.clientX < 28 && ev.touches.length === 1 && $('#sheet').hidden && $('#peek').hidden && loaded && (UI.ed || UI.op) ? t.clientX : null;
    sy = t.clientY; dx = 0; on = false;
  }, { passive: true });
  addEventListener('touchmove', (ev) => {
    if (sx == null) return;
    const t = ev.touches[0], x = t.clientX - sx, y = Math.abs(t.clientY - sy);
    if (!on && y > 24 && y > x) { reset(); return; }
    if (x > 10) on = true;
    if (!on) return;
    dx = Math.max(0, x);
    const k = Math.min(1, dx / 110);
    ind.style.opacity = k;
    ind.style.transform = `translate(${Math.min(dx, 120) * 0.5}px, -50%) scale(${0.7 + k * 0.3})`;
    $('#view').style.transform = `translateX(${Math.min(dx, 160) * 0.35}px)`;
  }, { passive: true });
  addEventListener('touchend', () => {
    if (sx == null) return;
    const go = on && dx >= 110;
    $('#view').style.transition = 'transform .15s';
    reset();
    if (go) { try { navigator.vibrate?.(8); } catch {} goBack(); }
  });
  addEventListener('touchcancel', reset);
}
// Trascina in giù dall'inizio della pagina per ricaricare
{
  const ptr = document.createElement('div');
  ptr.id = 'ptr';
  ptr.innerHTML = '<svg viewBox="0 0 24 24"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M20 4v4h-4"/></svg>';
  document.body.append(ptr);
  let y0 = null, dy = 0, busy = false;
  addEventListener('touchstart', (ev) => { y0 = ev.touches[0].clientX >= 28 && scrollY <= 0 && $('#sheet').hidden && $('#peek').hidden && loaded && !busy ? ev.touches[0].clientY : null; dy = 0; }, { passive: true });
  addEventListener('touchmove', (ev) => {
    if (y0 == null) return;
    dy = Math.max(0, ev.touches[0].clientY - y0);
    if (scrollY > 0) { y0 = null; dy = 0; }
    const k = Math.min(1, dy / 90);
    ptr.style.transform = `translate(-50%, ${Math.min(dy, 110) * 0.6 - 50}px) rotate(${k * 270}deg)`;
    ptr.style.opacity = k;
  }, { passive: true });
  addEventListener('touchend', async () => {
    if (y0 == null) return;
    y0 = null;
    if (dy < 90) { ptr.style.opacity = 0; ptr.style.transform = ''; return; }
    busy = true; ptr.classList.add('spin');
    try { if (await updateApp()) return; await load(); render(); note('Aggiornato'); } catch (e) { note(e.message); }
    busy = false; ptr.classList.remove('spin'); ptr.style.opacity = 0; ptr.style.transform = '';
  });
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
boot();
