// ===== MÓDULO PRODUCCIÓN MULTI-TUBO + PE =====
(function(){
  function ensureProdUI(){
    var tab = document.getElementById('tab-produccion');
    if (!tab) return;
    var prOF = document.getElementById('prOF');
    if (prOF && !prOF.__prodModuleHooked) {
      prOF.addEventListener('change', function(){ renderPrItemsProduccion(); });
      prOF.__prodModuleHooked = true;
    }
    var cant = document.getElementById('prCant');
    if (cant && cant.parentElement && !document.getElementById('prCantWrap')) {
      cant.parentElement.id = 'prCantWrap';
    }
    var peso = document.getElementById('prPeso');
    if (peso && peso.parentElement && !document.getElementById('prPesoWrap')) {
      peso.parentElement.id = 'prPesoWrap';
    }
    if (!document.getElementById('prItemsWrap') && prOF) {
      var grid = prOF.closest('.grid');
      if (grid) {
        var wrap = document.createElement('div');
        wrap.id = 'prItemsWrap';
        wrap.style.marginBottom = '12px';
        wrap.style.display = 'none';
        grid.parentNode.insertBefore(wrap, grid.nextSibling);
      }
    }
  }

  window.renderPrItemsProduccion = function(){
    ensureProdUI();
    var wrap = document.getElementById('prItemsWrap');
    var sel = document.getElementById('prOF');
    if (!wrap || !sel) return;
    var cantWrap = document.getElementById('prCantWrap');
    var pesoWrap = document.getElementById('prPesoWrap');
    var ofId = sel.value;
    var pres = ((typeof STATE !== 'undefined' && STATE.presupuestos) || []).find(function(x){ return x.id === ofId; });
    if (!ofId || !pres || !pres.items || !pres.items.length) {
      wrap.innerHTML = '';
      wrap.style.display = 'none';
      if (cantWrap) cantWrap.style.display = '';
      if (pesoWrap) pesoWrap.style.display = '';
      return;
    }
    if (cantWrap) cantWrap.style.display = 'none';
    if (pesoWrap) pesoWrap.style.display = 'none';
    wrap.style.display = 'block';

    var prods = (STATE.produccion || []).filter(function(x){ return x.ofId === pres.id; });
    var prodByItem = {};
    prods.forEach(function(pr){
      (pr.items || []).forEach(function(pi){
        var idx = -1;
        if (pi.itemId) idx = (pres.items || []).findIndex(function(it){ return it.itemId === pi.itemId; });
        if (idx === -1 && pi.diametro && pi.longitud) {
          idx = (pres.items || []).findIndex(function(it){ return N(it.diametro) === N(pi.diametro) && N(it.longitud) === N(pi.longitud); });
        }
        if (idx !== -1) prodByItem[idx] = (prodByItem[idx] || 0) + (N(pi.cantFab) || 0);
      });
    });

    var rowsHtml = (pres.items || []).map(function(it, idx){
      var presQ = N(it.cantidad) || 0;
      var yaProd = prodByItem[idx] || 0;
      var pesoDef = N(it.pesoUnitG) || 0;
      var pesoVal = pesoDef > 0 ? pesoDef.toFixed(1) : '';
      var desc = 'Ø' + it.diametro + ' × ' + it.longitud + ' mm' + (it.colorPrinc ? ' ' + it.colorPrinc : '');
      return '<tr>' +
        '<td><b>' + esc(desc) + '</b><br/><span style="font-size:10px;color:#64748b;">Cód: ' + esc(it.codigo || '—') + '</span></td>' +
        '<td class="num">' + presQ.toLocaleString('es-AR') + '</td>' +
        '<td class="num">' + yaProd.toLocaleString('es-AR') + '</td>' +
        '<td><input id="prItemCant_' + idx + '" class="pr-item-cant" data-idx="' + idx + '" type="number" min="0" value="0" style="width:100px;"/></td>' +
        '<td><input id="prItemPeso_' + idx + '" class="pr-item-peso" data-idx="' + idx + '" type="number" step="0.1" value="' + pesoVal + '" placeholder="Auto" style="width:100px;"/> g/u</td>' +
      '</tr>';
    }).join('');

    wrap.innerHTML = '<div class="text-[11px] font-extrabold text-slate-700 uppercase mb-2 text-center">Detalle de tubos fabricados en esta OF</div>' +
      '<table><thead><tr><th>Tubo</th><th class="num">Presup.</th><th class="num">Ya producido</th><th class="num">Cant. fabricada</th><th class="num">Peso real prom. (g/u)</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>';
  };

  window.registrarProduccion = function(){
    ensureProdUI();
    var f = document.getElementById('prFecha').value || today();
    var ofId = document.getElementById('prOF').value;
    var pres = (STATE.presupuestos || []).find(function(x){ return x.id === ofId; });
    if (!pres) return toast('Seleccioná una OF', 'err');

    var cantInputs = document.querySelectorAll('.pr-item-cant');
    var items = [], cant = 0, pesoProm = 0;

    if (cantInputs.length > 0) {
      var sumPeso = 0;
      cantInputs.forEach(function(el){
        var idx = parseInt(el.dataset.idx, 10);
        var it = (pres.items || [])[idx];
        if (!it) return;
        var cantFab = Math.max(0, parseInt(el.value, 10) || 0);
        if (cantFab <= 0) return;
        var pesoEl = document.getElementById('prItemPeso_' + idx);
        var pesoReal = pesoEl ? N(pesoEl.value) : 0;
        if (!(pesoReal > 0)) pesoReal = N(it.pesoUnitG) || 0;
        var papelKg = (N(it.papelKg) || 0) * cantFab;
        var adhSecoKg = (N(it.adhSecoKg) || 0) * cantFab;
        var pastaKg = (N(it.pastaTotalKg) || 0) * cantFab;
        var fP = (N(it.gramajePrinc) || 0) * (N(it.anchoPrinc) || 0);
        var fR = ((N(it.gramajeRell) || 0) * (N(it.anchoRell) || 0)) * (N(it.cantRelleno) || 0);
        var fT = (N(it.gramajeTapa) || 0) * (N(it.anchoTapa) || 0);
        var sumF = fP + fR + fT || 1;
        items.push({
          itemId: it.itemId, diametro: it.diametro, longitud: it.longitud,
          cantFab: cantFab, pesoReal: pesoReal,
          papelKg: papelKg, adhSecoKg: adhSecoKg, pastaKg: pastaKg,
          kgPrinc: papelKg * (fP / sumF), kgRell: papelKg * (fR / sumF), kgTapa: papelKg * (fT / sumF),
          anchoPrinc: it.anchoPrinc, gramajePrinc: it.gramajePrinc,
          anchoRell: it.anchoRell, gramajeRell: it.gramajeRell, cantRelleno: it.cantRelleno,
          anchoTapa: it.anchoTapa, gramajeTapa: it.gramajeTapa
        });
        cant += cantFab;
        sumPeso += cantFab * pesoReal;
      });
      if (!cant) return toast('Ingresá cantidad fabricada de al menos un tubo', 'err');
      pesoProm = cant > 0 ? sumPeso / cant : 0;
    } else {
      cant = Math.max(0, parseInt(document.getElementById('prCant').value, 10) || 0);
      if (!cant) return toast('Ingresá la cantidad fabricada', 'err');
      pesoProm = N(document.getElementById('prPeso').value);
      var totalIt = (pres.items || []).reduce(function(s, x){ return s + (N(x.cantidad) || 0); }, 0) || 1;
      items = (pres.items || []).map(function(it){
        var ratio = cant / totalIt;
        var cantFab = Math.round((N(it.cantidad) || 0) * ratio);
        var papelKg = (N(it.papelKg) || 0) * cantFab;
        var adhSecoKg = (N(it.adhSecoKg) || 0) * cantFab;
        var pastaKg = (N(it.pastaTotalKg) || 0) * cantFab;
        var fP = (N(it.gramajePrinc) || 0) * (N(it.anchoPrinc) || 0);
        var fR = ((N(it.gramajeRell) || 0) * (N(it.anchoRell) || 0)) * (N(it.cantRelleno) || 0);
        var fT = (N(it.gramajeTapa) || 0) * (N(it.anchoTapa) || 0);
        var sumF = fP + fR + fT || 1;
        return {
          itemId: it.itemId, diametro: it.diametro, longitud: it.longitud,
          cantFab: cantFab, pesoReal: pesoProm,
          papelKg: papelKg, adhSecoKg: adhSecoKg, pastaKg: pastaKg,
          kgPrinc: papelKg * (fP / sumF), kgRell: papelKg * (fR / sumF), kgTapa: papelKg * (fT / sumF),
          anchoPrinc: it.anchoPrinc, gramajePrinc: it.gramajePrinc,
          anchoRell: it.anchoRell, gramajeRell: it.gramajeRell, cantRelleno: it.cantRelleno,
          anchoTapa: it.anchoTapa, gramajeTapa: it.gramajeTapa
        };
      });
    }

    STATE.produccion.push({
      id: uid('prod'), fecha: f,
      ofId: pres.id, ofNumero: pres.ordenNumero, presNumero: pres.numero,
      cliente: pres.clienteRazonSocial,
      cantidad: cant, pesoPromedio: pesoProm, items: items
    });
    save(['produccion']);
    if (typeof renderProduccion === 'function') renderProduccion();
    toast('Producción registrada', 'ok');
  };

  window.renderProduccion = function(){
    ensureProdUI();
    var sel = document.getElementById('prOF');
    if (!sel) return;
    var cur = sel.value;
    sel.innerHTML = '<option value="">— Seleccionar OF —</option>' +
      (STATE.presupuestos || []).filter(function(p){ return !p.archivado || (p.esStock && !p.ofArchivada); }).slice().reverse().map(function(p){
        return '<option value="' + p.id + '">' + esc(p.ordenNumero) + ' · ' + esc(p.clienteRazonSocial) + '</option>';
      }).join('');
    if (cur && (STATE.presupuestos || []).some(function(p){ return p.id === cur; })) sel.value = cur;
    if (typeof renderPrItemsProduccion === 'function') renderPrItemsProduccion();

    var mes = today().slice(0, 7);
    var mesProd = (STATE.produccion || []).filter(function(p){ return (p.fecha || '').slice(0, 7) === mes; });
    var tubos = 0, kgTubo = 0, kgTuboTeorico = 0, kgCarton = 0, kgAdh = 0, kgPasta = 0;
    var compraMap = new Map();
    var ingDesp = document.getElementById('ingDesperdicio');
    var merma = N(ingDesp ? ingDesp.value : 10) / 100;
    var desperdicio = 1 + merma;

    mesProd.forEach(function(p){
      tubos += N(p.cantidad) || 0;
      kgTubo += ((N(p.cantidad) || 0) * (N(p.pesoPromedio) || 0)) / 1000;
      (p.items || []).forEach(function(it){
        kgTuboTeorico += (N(it.papelKg) || 0) + (N(it.adhSecoKg) || 0);
        kgCarton += N(it.papelKg) || 0;
        kgAdh += N(it.adhSecoKg) || 0;
        kgPasta += N(it.pastaKg) || 0;
        var add = function(k, v){ compraMap.set(k, (compraMap.get(k) || 0) + (N(v) || 0)); };
        add('Cartón principal ' + it.anchoPrinc + '/' + it.gramajePrinc, it.kgPrinc);
        add('Cartón relleno ' + it.anchoRell + '/' + it.gramajeRell, it.kgRell);
        add('Cartón tapa ' + it.anchoTapa + '/' + it.gramajeTapa, it.kgTapa);
        add('Pasta MD50', it.pastaKg);
      });
    });

    var gfIds = ['gfAlq','gfExp','gfCon','gfSue','gfArca','gfRen','gfMun','gfPre','gfEpec','gfPro'];
    var gfTotal = gfIds.reduce(function(s, id){ var el = document.getElementById(id); return s + (el ? N(el.value) : 0); }, 0);
    if (!gfTotal && STATE.config && STATE.config.gastosFijosHistorial) {
      var histGF = STATE.config.gastosFijosHistorial;
      if (histGF[mes] && histGF[mes].total) gfTotal = N(histGF[mes].total);
      else {
        var keys = Object.keys(histGF);
        if (keys.length) gfTotal = N(histGF[keys[keys.length - 1]].total) || 0;
      }
    }

    var cfKg = kgTubo > 0 ? gfTotal / kgTubo : 0;
    if (document.getElementById('pmTubos')) document.getElementById('pmTubos').textContent = tubos.toLocaleString('es-AR');
    if (document.getElementById('pmKgTubo')) document.getElementById('pmKgTubo').textContent = kgTubo.toFixed(1);
    var desvioKg = kgTubo - kgTuboTeorico;
    var desvioPct = kgTuboTeorico > 0 ? (desvioKg / kgTuboTeorico) * 100 : 0;
    if (document.getElementById('pmKgTuboInfo')) {
      document.getElementById('pmKgTuboInfo').textContent = 'Teórico (fórmula): ' + kgTuboTeorico.toFixed(1) + ' kg · Desvío real: ' + (desvioKg >= 0 ? '+' : '') + desvioKg.toFixed(2) + ' kg (' + desvioPct.toFixed(2) + '%)';
    }
    if (document.getElementById('pmCarton')) document.getElementById('pmCarton').textContent = kgCarton.toFixed(2);
    if (document.getElementById('pmAdh')) document.getElementById('pmAdh').textContent = kgAdh.toFixed(2);
    if (document.getElementById('pmCompP')) document.getElementById('pmCompP').textContent = kgPasta.toFixed(1);
    if (document.getElementById('pmCFKg')) document.getElementById('pmCFKg').textContent = money(cfKg);

    var arr = Array.from(compraMap.entries());
    if (document.getElementById('prCompra')) {
      document.getElementById('prCompra').innerHTML = arr.length
        ? arr.map(function(kv){
            var k = kv[0], v = kv[1];
            return '<tr><td>' + esc(k) + '</td><td class="num">' + v.toFixed(2) + '</td><td class="num">' + (merma * 100).toFixed(0) + ' %</td><td class="num"><b>' + (v * desperdicio).toFixed(2) + '</b></td></tr>';
          }).join('')
        : '<tr><td colspan="4" class="empty">Sin producción registrada.</td></tr>';
    }

    var hist = (STATE.produccion || []).slice().reverse();
    if (document.getElementById('prHist')) {
      document.getElementById('prHist').innerHTML = hist.length ? hist.map(function(p){
        var detItems = (p.items || []).filter(function(it){ return (N(it.cantFab) || 0) > 0; }).map(function(it){
          return 'Ø' + it.diametro + '×' + it.longitud + ': ' + (N(it.cantFab) || 0) + ' u.';
        }).join(' · ');
        var detHtml = detItems ? '<br/><span style="font-size:9px;color:#64748b;">' + esc(detItems) + '</span>' : '';
        return '<tr>' +
          '<td>' + formatoFecha(p.fecha) + '</td>' +
          '<td>' + esc(p.ofNumero) + ' · ' + esc(p.cliente || '') + detHtml + '</td>' +
          '<td class="num">' + (N(p.cantidad) || 0).toLocaleString('es-AR') + '</td>' +
          '<td class="num">' + (N(p.pesoPromedio) || 0).toFixed(1) + ' g</td>' +
          '<td class="num">' + (((N(p.cantidad) || 0) * (N(p.pesoPromedio) || 0)) / 1000).toFixed(2) + ' kg</td>' +
          '<td><button class="btn btn-danger btn-sm" onclick="eliminarProduccion(\'' + p.id + '\')"><i class="fa-solid fa-trash"></i></button></td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="6" class="empty">Sin registros.</td></tr>';
    }
  };

  setTimeout(function(){ ensureProdUI(); if (typeof renderProduccion === 'function') renderProduccion(); }, 50);
})();
// ===== FIN MÓDULO PRODUCCIÓN MULTI-TUBO =====