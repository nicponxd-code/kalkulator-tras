/* Trzyma kalkulator w pamieci telefonu, zeby dzialal bez internetu.
   WERSJA jest liczona z zawartosci plikow przy budowaniu (build.py) — kazda
   zmiana aplikacji daje nowy numer, a telefon sam pobiera nowa wersje przy
   nastepnym otwarciu z zasiegiem. */
const WERSJA = 'kalkulator-tras-760fc7ea2e';
const PLIKI = ['./', './index.html', './manifest.json',
               './ikona-180.png', './ikona-192.png', './ikona-512.png'];

self.addEventListener('install', function (e) {
  // cache:'reload' — omijamy pamiec HTTP, zeby nie zapisac starej kopii.
  // Bez lapania bledow: jesli zapis sie nie uda, instalacja ma sie nie udac
  // i przegladarka sprobuje ponownie. (Poprzednio blad byl polykany i telefon
  // mogl zostac z pusta pamiecia, przekonany, ze ma wszystko.)
  e.waitUntil(
    caches.open(WERSJA)
      .then(function (c) {
        return c.addAll(PLIKI.map(function (u) { return new Request(u, { cache: 'reload' }); }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (klucze) {
      return Promise.all(klucze.map(function (k) {
        if (k.indexOf('kalkulator-tras-') === 0 && k !== WERSJA) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Otwarcie strony (takze z ikony na ekranie) — zawsze aplikacja z pamieci.
  if (req.mode === 'navigate') {
    e.respondWith(
      caches.match('./index.html', { ignoreSearch: true }).then(function (r) {
        return r || fetch(req);
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (r) {
      if (r) return r;
      return fetch(req).then(function (odp) {
        if (odp && odp.status === 200 && odp.type === 'basic') {
          const kopia = odp.clone();
          caches.open(WERSJA).then(function (c) { c.put(req, kopia); });
        }
        return odp;
      });
    })
  );
});
