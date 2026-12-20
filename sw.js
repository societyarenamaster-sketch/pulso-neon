/* Pulso Neon — service worker (v20dez-11)
   ATENÇÃO NA PUBLICAÇÃO: service worker só controla a página se estiver
   na MESMA pasta dela (ou acima). Este arquivo fica em assets/ no
   projeto, mas no link oficial ele precisa ser publicado TAMBÉM na
   raiz do site como "sw.js" (ao lado do index.html), junto da pasta
   assets/ inteira (manifest + ícones). O index.html registra "sw.js"
   (raiz); se ele não estiver lá, o registro falha em silêncio e o
   botão INSTALAR APP cai nas instruções manuais.
   Estratégia: rede primeiro (o jogo atualiza sempre no mesmo link,
   nada de versão velha presa no cache), cache só como reserva
   offline da tela inicial e dos ícones. */
var CACHE = "pulso-neon-v20dez-11";
var CORE = ["./", "./index.html", "./assets/manifest.webmanifest",
  "./assets/icon-192.png", "./assets/icon-512.png",
  "./assets/icon-maskable-512.png", "./assets/apple-touch-icon.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(CORE).catch(function () {}); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return; /* fontes/MQTT: direto na rede */
  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        return hit || caches.match("./index.html");
      });
    })
  );
});
