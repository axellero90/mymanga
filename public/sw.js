// Service worker di MyManga: serve solo a installare l'app sulla schermata Home.
// Non salva l'app in cache: si usa sempre la versione online più recente.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
