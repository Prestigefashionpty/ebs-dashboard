/* Ofertas: descuento a toda la hoja (%) y precios de oferta por grupo, marca,
   temporada, año o referencia ("todos los sombreros a $5", "maletas a $15", "Nautica -20%").
   Se configuran en 💲 Precios, viajan en el link del cliente y en el catálogo descargado,
   y en las tarjetas se ve el precio SAP tachado y el precio de oferta. */
(function(){
  if(typeof PRODUCTS === 'undefined' || typeof pcApply !== 'function') return;
  var $ = function(id){ return document.getElementById(id); };
  var esFile = document.documentElement.classList.contains('cl-file');
  document.querySelectorAll('#of-css,#of-box').forEach(function(e){ e.remove(); });

  /* precio SAP de cada producto (no cambia con condiciones ni ofertas) */
  PRODUCTS.forEach(function(p){ if(p.ps == null) p.ps = (p.precio0 != null ? p.precio0 : p.precio); });
  if(typeof PC !== 'object' || !PC) window.PC = { on: false, rows: [] };
  if(!(PC.dg >= 0)) PC.dg = 0;
  if(!Array.isArray(PC.of)) PC.of = [];

  var CAMPOS = { grupo: 'Grupo', marca: 'Marca', temp: 'Temporada', year: 'Año', ref: 'Referencia' };
  function r2(n){ return Math.round(n * 100) / 100; }
  function norm(s){ return String(s == null ? '' : s).trim().toUpperCase(); }
  function ofertaDe(p){
    for(var i = 0; i < PC.of.length; i++){
      var o = PC.of[i], v = parseFloat(o.v);
      if(!o.c || !(v > 0) || !String(o.x || '').trim()) continue;
      var val = norm(p[o.c]), x = norm(o.x);
      if(o.c === 'ref' ? val.indexOf(x) === 0 : val === x) return o;
    }
    return null;
  }
  function precioFinal(p){
    var x = p.ps * (typeof pcFactor === 'function' ? pcFactor(p.year) : 1);
    var o = ofertaDe(p);
    if(o){ var v = parseFloat(o.v); if(o.t === '$') return r2(v); return r2(x * (1 - Math.min(v, 100) / 100)); }
    var dg = parseFloat(PC.dg) || 0;
    if(dg > 0) x = x * (1 - Math.min(dg, 100) / 100);
    return r2(x);
  }
  function activo(){ return !!(PC.on || parseFloat(PC.dg) > 0 || PC.of.some(function(o){ return parseFloat(o.v) > 0 && String(o.x || '').trim(); })); }

  window.pcApply = function(){
    if(!esFile) PRODUCTS.forEach(function(p){ p.precio0 = p.ps; p.precio = precioFinal(p); });
    Object.keys(cart).forEach(function(k){ var p = PRODUCTS.find(function(x){ return x.ref === k; }); if(p) cart[k].precio = p.precio; });
    var b = $('pc-btn');
    if(b){ b.style.outline = activo() ? '2px solid var(--accent)' : 'none'; b.title = activo() ? 'Precios y ofertas ACTIVOS' : 'Precios y ofertas'; }
    if(typeof updateCart === 'function') updateCart();
    if(typeof applyFilters === 'function' && typeof filtered !== 'undefined') applyFilters();
  };

  /* ---- cómo se ve el precio ---- */
  var st = document.createElement('style'); st.id = 'of-css';
  st.textContent =
    '.of-sap{color:var(--muted);text-decoration:line-through;font-weight:500;font-size:.85em;margin-right:5px;}' +
    '.of-new{color:var(--red,#ef4444);font-weight:800;}' +
    '.of-pct{display:inline-block;background:var(--red,#ef4444);color:#fff;font-size:10px;font-weight:800;border-radius:4px;padding:1px 5px;margin-left:5px;vertical-align:middle;}' +
    '.card-price.of,.list-price.of{display:flex;flex-wrap:wrap;align-items:baseline;gap:0;}' +
    '#pc-modal .modal{max-width:520px!important;}' +
    '#of-box{border-top:1px solid var(--border);margin-top:14px;padding-top:14px;}' +
    '#of-box h4{margin:0 0 8px;font-size:14px;}' +
    '#of-box .of-dg{display:flex;align-items:center;gap:8px;margin-bottom:14px;font-size:13px;}' +
    '#of-box .of-dg input{width:80px;}' +
    '#of-box .of-row{display:grid;grid-template-columns:96px 1fr 86px 70px 28px;gap:6px;margin-bottom:6px;align-items:center;}' +
    '#of-box select,#of-box input{background:var(--surface2);border:1px solid var(--border);color:var(--text);border-radius:6px;padding:7px 8px;font-size:12px;width:100%;}' +
    '#of-box .of-del{background:none;border:none;color:var(--muted);cursor:pointer;font-size:16px;}' +
    '#of-box .of-note{font-size:12px;color:var(--muted);margin:6px 0 10px;}' +
    '@media(max-width:768px){#of-box .of-row{grid-template-columns:1fr 1fr;}#of-box .of-row .of-del{justify-self:end;}}';
  document.head.appendChild(st);

  function money(n){ return '$' + (+n).toFixed(2); }
  function precioHTML(p){
    if(!(p.ps > 0) || !(p.precio < p.ps - 0.004)) return null;
    var pct = Math.round((1 - p.precio / p.ps) * 100);
    return '<span class="of-sap">' + money(p.ps) + '</span><span class="of-new">' + money(p.precio) + '</span>' + (pct > 0 ? '<span class="of-pct">-' + pct + '%</span>' : '');
  }
  function envolver(nombre, clase){
    var orig = window[nombre]; if(typeof orig !== 'function') return;
    window[nombre] = function(p){
      var h = orig.apply(this, arguments), nuevo = precioHTML(p);
      if(!nuevo) return h;
      var a = '<span class="' + clase + '">$' + p.precio.toFixed(2) + '</span>', a2 = '<div class="' + clase + '">$' + p.precio.toFixed(2) + '</div>';
      if(h.indexOf(a) >= 0) return h.replace(a, '<span class="' + clase + ' of">' + nuevo + '</span>');
      if(h.indexOf(a2) >= 0) return h.replace(a2, '<div class="' + clase + ' of">' + nuevo + '</div>');
      return h;
    };
  }
  envolver('cardHTML', 'card-price');
  envolver('listHTML', 'list-price');
  var _op = window.openProduct;
  if(typeof _op === 'function') window.openProduct = function(ref){
    var r = _op.apply(this, arguments);
    var p = PRODUCTS.find(function(x){ return x.ref === ref; }), el = $('m-precio'), h = p && precioHTML(p);
    if(el && h) el.innerHTML = h;
    return r;
  };

  /* ---- configuración en el modal de Precios ---- */
  function unicos(c){
    var s = {}; PRODUCTS.forEach(function(p){ var v = p[c]; if(v != null && String(v).trim() !== '') s[String(v)] = 1; });
    return Object.keys(s).sort();
  }
  function esc(v){ return String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  function cuantos(o){ var n = 0; if(!o.x) return 0; PRODUCTS.forEach(function(p){ if(ofertaDe({ ref: p.ref, grupo: p.grupo, marca: p.marca, temp: p.temp, year: p.year }) === o) n++; }); return n; }
  function render(){
    var box = $('of-box'); if(!box) return;
    var dl = {};
    box.innerHTML =
      '<h4>Descuento a toda la hoja</h4>' +
      '<div class="of-dg"><input type="number" min="0" max="90" step="1" id="of-dg" value="' + (parseFloat(PC.dg) || '') + '" placeholder="0"> % de descuento a todo lo que no tenga una oferta propia</div>' +
      '<h4>Precios de oferta</h4>' +
      '<div class="of-note">Ej.: Grupo SOMBREROS → $ precio fijo 5 · Grupo MALETAS → $ 15 · Marca NAUTICA → % 20. Si un producto cae en dos, gana la de más arriba. Lo que tiene oferta no lleva además el descuento a toda la hoja.</div>' +
      '<div id="of-rows">' + PC.of.map(function(o, i){
        var lid = 'of-dl-' + (o.c || 'grupo');
        if(!dl[lid]) dl[lid] = (o.c === 'ref') ? [] : unicos(o.c || 'grupo');
        var n = cuantos(o);
        return '<div class="of-row" data-i="' + i + '">' +
          '<select data-k="c">' + Object.keys(CAMPOS).map(function(k){ return '<option value="' + k + '"' + (o.c === k ? ' selected' : '') + '>' + CAMPOS[k] + '</option>'; }).join('') + '</select>' +
          '<input data-k="x" list="' + lid + '" value="' + esc(o.x || '') + '" placeholder="' + (o.c === 'ref' ? 'Empieza con…' : 'Escoge o escribe') + '" title="' + n + ' productos">' +
          '<select data-k="t"><option value="$"' + (o.t !== '%' ? ' selected' : '') + '>$ fijo</option><option value="%"' + (o.t === '%' ? ' selected' : '') + '>% desc.</option></select>' +
          '<input data-k="v" type="number" min="0" step="0.01" value="' + esc(o.v || '') + '" placeholder="' + (o.t === '%' ? '%' : '$') + '">' +
          '<button type="button" class="of-del" title="Quitar">✕</button></div>';
      }).join('') + '</div>' +
      Object.keys(dl).map(function(id){ return '<datalist id="' + id + '">' + dl[id].map(function(v){ return '<option value="' + esc(v) + '">'; }).join('') + '</datalist>'; }).join('') +
      '<button type="button" class="btn" id="of-add" style="width:100%;background:var(--surface2);border:1px solid var(--border);color:var(--text);padding:10px;margin:4px 0 4px">+ Agregar oferta</button>' +
      '<div class="of-note">En las tarjetas se ve el precio SAP tachado y el de oferta. Las ofertas viajan en el link del cliente y en el catálogo descargado.</div>';
    $('of-dg').oninput = function(){ PC.dg = Math.max(0, Math.min(90, parseFloat(this.value) || 0)); };
    $('of-add').onclick = function(){ PC.of.push({ c: 'grupo', x: '', t: '$', v: '' }); render(); };
    box.querySelectorAll('.of-row').forEach(function(row){
      var i = +row.dataset.i;
      row.querySelectorAll('[data-k]').forEach(function(el){
        el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', function(){
          PC.of[i][el.dataset.k] = el.value;
          if(el.tagName === 'SELECT') render();
        });
      });
      row.querySelector('.of-del').onclick = function(){ PC.of.splice(i, 1); render(); };
    });
  }
  var modal = $('pc-modal');
  if(modal && !esFile){
    var tit = modal.querySelector('.modal-header div'); if(tit) tit.textContent = 'Precios y ofertas';
    var save = modal.querySelector('.btn-primary');
    var box = document.createElement('div'); box.id = 'of-box';
    if(save) save.parentNode.insertBefore(box, save);
    var _open = window.openPriceCond;
    window.openPriceCond = function(){ var r = _open.apply(this, arguments); render(); return r; };
    var pb = $('pc-btn'); if(pb) pb.innerHTML = '💲 Precios / Ofertas';
  }

  pcApply();
})();
