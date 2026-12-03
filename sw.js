/* Service worker do app instalado. Busca sempre a versão nova na rede e só usa a cópia guardada sem internet.
   Pedidos para outros domínios (Firebase, Google) passam direto, sem cache. */
var CACHE = "dashboard-v6";
self.addEventListener("install", function(){ self.skipWaiting(); });
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return k!==CACHE; }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch", function(e){
  var r = e.request;
  if(r.method!=="GET" || new URL(r.url).origin!==self.location.origin) return;
  /* "no-cache" faz o navegador confirmar com o servidor se há versão nova, em vez de usar a cópia de até 10 minutos do GitHub Pages. */
  var req = r.mode==="navigate" ? new Request(r.url, {cache:"no-cache", credentials:"same-origin"}) : new Request(r, {cache:"no-cache"});
  e.respondWith(fetch(req).then(function(res){
    if(res && res.ok){ var c = res.clone(); caches.open(CACHE).then(function(cache){ cache.put(r, c); }); }
    return res;
  }).catch(function(){ return caches.match(r).then(function(x){ return x || caches.match("./"); }); }));
});
