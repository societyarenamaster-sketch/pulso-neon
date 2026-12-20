/* Pulso Neon — service worker (v20dez-21)
   PUBLICAÇÃO (GitHub Pages /pulso-neon/): este arquivo vai na RAIZ
   do site como "sw.js", ao lado do index.html, junto de
   manifest.webmanifest, icon-192.png, icon-512.png,
   icon-maskable-512.png e apple-touch-icon.png (todos na raiz).
   É isso que faz o Chrome aceitar INSTALAR o app de verdade —
   manifesto embutido como data: no HTML não instala.
   Estratégia: rede primeiro (o jogo atualiza sempre no mesmo link,
   nada de versão velha presa no cache), cache só como reserva
   offline da tela inicial e dos ícones. */
var CACHE = "pulso-neon-v20dez-21";
var CORE = ["./", "./index.html", "./manifest.webmanifest",
  "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png",
  "./apple-touch-icon.png", "./assets/manifest.webmanifest",
  "./assets/icon-192.png", "./assets/icon-512.png",
  "./assets/icon-maskable-512.png", "./assets/apple-touch-icon.png", "./assets/tiro.mp3", "./tiro.mp3"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) {
        /* um por um: se um arquivo faltar, os outros ainda entram */
        return Promise.all(CORE.map(function (u) {
          return c.add(u).catch(function () {});
        }));
      })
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
        if (hit) return hit;
        if (req.mode === "navigate") return caches.match("./index.html");
        return new Response("", { status: 504, statusText: "offline" });
      });
    })
  );
});
