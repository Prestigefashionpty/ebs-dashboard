/* Catálogo Ventas — funciona sin internet.
   - La página: primero intenta bajar la versión del día; si no hay internet, usa la guardada.
   - Las fotos: se guardan cuando se ven (o con "Usar sin internet") y salen de lo guardado.
   - La librería de Excel: se guarda la primera vez que se usa. */
var PAGINA = 'cv-pagina-v1', FOTOS = 'cv-fotos-v1', LIBS = 'cv-libs-v1';
var MAX_FOTOS = 1500;

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(PAGINA).then(function(c){
    return c.addAll(['./', './manifest.webmanifest', './icon-192.png', './icon-512.png']).catch(function(){});
  }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){ return [PAGINA, FOTOS, LIBS].indexOf(k) < 0 && k.indexOf('cv-') === 0; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

function conTope(p, ms){
  return new Promise(function(ok, ko){
    var t = setTimeout(function(){ ko(new Error('tiempo')); }, ms);
    p.then(function(r){ clearTimeout(t); ok(r); }, function(e){ clearTimeout(t); ko(e); });
  });
}

var recortando = false;
function recortar(){
  if(recortando) return; recortando = true;
  caches.open(FOTOS).then(function(c){
    return c.keys().then(function(ks){
      var sobran = ks.length - MAX_FOTOS;
      return Promise.all(ks.slice(0, Math.max(0, sobran)).map(function(k){ return c.delete(k); }));
    });
  }).then(function(){ recortando = false; }, function(){ recortando = false; });
}

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);

  /* la página (con o sin ?c= del link del cliente) */
  if(req.mode === 'navigate' && url.origin === self.location.origin){
    e.respondWith(
      conTope(fetch(req), 8000).then(function(r){
        if(r && r.ok){ var copia = r.clone(); caches.open(PAGINA).then(function(c){ c.put('./', copia); }); }
        return r;
      }).catch(function(){
        return caches.open(PAGINA).then(function(c){ return c.match('./'); }).then(function(r){
          return r || new Response('<h2 style="font-family:sans-serif">Sin internet y el catálogo todavía no está guardado en este equipo.</h2>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
        });
      })
    );
    return;
  }

  /* fotos */
  if(url.hostname === 'tmpmulimph2.olk.topmanage.cloud' && url.pathname.toLowerCase().indexOf('pic.aspx') >= 0){
    e.respondWith(caches.open(FOTOS).then(function(c){
      return c.match(req.url).then(function(hit){
        if(hit) return hit;
        return fetch(req.url, { mode: 'no-cors' }).then(function(r){
          c.put(req.url, r.clone()).then(recortar, function(){});
          return r;
        });
      });
    }));
    return;
  }

  /* librería de Excel */
  if(url.hostname === 'cdn.sheetjs.com' || url.hostname === 'cdn.jsdelivr.net'){
    e.respondWith(caches.open(LIBS).then(function(c){
      return c.match(req.url).then(function(hit){
        var red = fetch(req).then(function(r){ c.put(req.url, r.clone()); return r; });
        return hit || red;
      });
    }));
    return;
  }

  /* archivos propios (manifest, íconos) */
  if(url.origin === self.location.origin){
    e.respondWith(fetch(req).catch(function(){ return caches.match(req, { ignoreSearch: true }); }));
  }
});
