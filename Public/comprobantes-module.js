// ===== MÓDULO COMPROBANTES (FACTURAS Y REMITOS) v4 =====
window._comprobantesModalCSS = function(){
  if (document.getElementById('compModalCSS')) return;
  var st = document.createElement('style');
  st.id = 'compModalCSS';
  st.textContent = '#modalComprobantesBg input[type="checkbox"]{width:16px !important;min-width:16px !important;height:16px !important;padding:0 !important;margin:0 !important;border:1px solid #cbd5e1 !important;border-radius:3px !important;background:#fff !important;box-shadow:none !important;flex:0 0 auto !important;display:inline-block !important;} #modalComprobantesBg .compCheckRow{display:flex !important;align-items:center !important;justify-content:flex-start !important;gap:8px !important;text-align:left !important;margin-bottom:6px !important;font-size:11px !important;width:auto !important;cursor:pointer;} #modalComprobantesBg .compCheckRow input{margin-top:0 !important;}';
  document.head.appendChild(st);
};

window._getUnidadesPres = function(p){
  return (p && p.items ? p.items : []).reduce(function(s,x){ return s + (N(x.cantidad) || 0); }, 0);
};

window._getItemDesc = function(it){
  if (!it) return '';
  var col = (it.colorPrinc ? ' ' + it.colorPrinc : '');
  var esp = (it.espesor ? ' · Esp ' + N(it.espesor).toFixed(2) + 'mm' : '');
  return 'Ø' + it.diametro + ' × ' + it.longitud + ' mm' + col + esp;
};

window._getDescPct = function(p, isAnticipada){
  if (!p) return 0;
  var base = N(p.descuentoPct) || 0;
  if (isAnticipada) return base > 0 ? base : 5;
  return base;
};

window._getTotalPresupuesto = function(p, isAnticipada){
  var subtotalBase = (p.items || []).reduce(function(s,x){ return s + (N(x.precioVentaTotal) || 0); }, 0);
  var ivaPct = p.ivaPct !== undefined ? N(p.ivaPct) : 21;
  var descPct = window._getDescPct(p, isAnticipada);
  var descMonto = subtotalBase * (descPct / 100);
  var subConDesc = subtotalBase - descMonto;
  var ivaMonto = subConDesc * (ivaPct / 100);
  var total = subConDesc + ivaMonto;
  return {
    subtotalBase: Math.round(subtotalBase * 100) / 100,
    descPct: descPct,
    ivaPct: ivaPct,
    descMonto: Math.round(descMonto * 100) / 100,
    subConDesc: Math.round(subConDesc * 100) / 100,
    ivaMonto: Math.round(ivaMonto * 100) / 100,
    total: Math.round(total * 100) / 100
  };
};

window._getRemitoLineas = function(p, r){
  var lines = [];
  if (!p || !p.items) return lines;
  if (r && Array.isArray(r.items) && r.items.length) {
    r.items.forEach(function(x){
      var idx = (x.itemIdx !== undefined && x.itemIdx !== null) ? parseInt(x.itemIdx,10) : -1;
      if (isNaN(idx) || idx < 0 || !p.items[idx]) {
        if (x.itemId) {
          var f = p.items.findIndex(function(it){ return it.itemId === x.itemId; });
          if (f !== -1) idx = f;
        }
      }
      if (isNaN(idx) || idx < 0 || !p.items[idx]) {
        if (x.codigo) {
          var f2 = p.items.findIndex(function(it){ return it.codigo === x.codigo; });
          if (f2 !== -1) idx = f2;
        }
      }
      if (idx >= 0 && p.items[idx]) {
        lines.push({ itemIdx: idx, cantidad: N(x.cantidad)||0, item: p.items[idx] });
      }
    });
    return lines;
  }
  var idxL = -1;
  if (r && r.itemIdx !== undefined && r.itemIdx !== null) idxL = parseInt(r.itemIdx,10);
  if ((isNaN(idxL) || idxL < 0) && r && r.itemId) {
    var fi = p.items.findIndex(function(it){ return it.itemId === r.itemId; });
    if (fi !== -1) idxL = fi;
  }
  if ((isNaN(idxL) || idxL < 0) && r && r.codigo) {
    var fi2 = p.items.findIndex(function(it){ return it.codigo === r.codigo; });
    if (fi2 !== -1) idxL = fi2;
  }
  if (isNaN(idxL) || idxL < 0) {
    var txt = String(((r&&r.descripcion)||'') + ' ' + ((r&&r.obs)||'') + ' ' + ((r&&r.transporte)||''));
    if (txt.trim()) {
      for (var k = 0; k < p.items.length; k++) {
        var it = p.items[k];
        if (txt.indexOf(String(it.diametro)) !== -1 && txt.indexOf(String(it.longitud)) !== -1) {
          idxL = k; break;
        }
      }
    }
  }
  if (isNaN(idxL) || idxL < 0) idxL = 0;
  if (p.items[idxL]) {
    lines.push({ itemIdx: idxL, cantidad: N(r && r.cantidad)||0, item: p.items[idxL] });
  }
  return lines;
};

window._getRemitoTotalCant = function(p, r){
  var lines = window._getRemitoLineas(p, r);
  var s = 0;
  lines.forEach(function(L){ s += L.cantidad; });
  return s;
};

window._getUnidadesRemitidasPorItem = function(p, idx){
  var sum = 0;
  (p.remitos || []).forEach(function(r){
    var lines = window._getRemitoLineas(p, r);
    lines.forEach(function(L){ if (L.itemIdx === idx) sum += L.cantidad; });
  });
  return sum;
};

window._getUnidadesFacturadasPorItem = function(p, idx){
  var sum = 0;
  (p.facturas || []).forEach(function(f){
    if (f.items && f.items.length) {
      f.items.forEach(function(fi){
        if (parseInt(fi.itemIdx,10) === idx) sum += N(fi.cantidad)||0;
      });
    } else if ((p.items || []).length === 1 && idx === 0) {
      sum += N(f.cantidad)||0;
    }
  });
  return sum;
};

window._getUnidadesFacturadas = function(p){
  if (!p || !p.facturas || !p.facturas.length) return 0;
  return p.facturas.reduce(function(s,f){ return s + (N(f.cantidad) || 0); }, 0);
};

window._getImporteFacturado = function(p){
  if (!p || !p.facturas || !p.facturas.length) return 0;
  return p.facturas.reduce(function(s,f){ return s + (N(f.importe) || 0); }, 0);
};

window.obtenerTotalFacturadoPres = function(p){
  if (!p || !p.facturas || !p.facturas.length) return null;
  var s = window._getImporteFacturado(p);
  return s > 0 ? s : null;
};

window._calcImporteFacturaLines = function(p, lines, descPctOverride){
  var subtotal = 0;
  lines.forEach(function(L){
    var it = p.items[L.itemIdx];
    if (!it) return;
    subtotal += (N(L.cantidad)||0) * (N(it.precioVentaUnitario)||0);
  });
  var ivaPct = p.ivaPct !== undefined ? N(p.ivaPct) : 21;
  var descPct = descPctOverride !== undefined ? N(descPctOverride) : (N(p.descuentoPct) || 0);
  var descMonto = subtotal * (descPct/100);
  var subConDesc = subtotal - descMonto;
  var ivaMonto = subConDesc * (ivaPct/100);
  var total = subConDesc + ivaMonto;
  return {
    subtotal: Math.round(subtotal*100)/100,
    descMonto: Math.round(descMonto*100)/100,
    subConDesc: Math.round(subConDesc*100)/100,
    ivaMonto: Math.round(ivaMonto*100)/100,
    total: Math.round(total*100)/100
  };
};

window._calcImporteFacturaItem = function(p, itemIdx, cant){
  return window._calcImporteFacturaLines(p, [{ itemIdx: itemIdx, cantidad: cant }]);
};

window.sincronizarProduccionRemitos = function(p){
  if (!p) return;
  var rems = p.remitos || [];
  if (!rems.length) return;
  var remByItem = {};
  rems.forEach(function(r){
    var lines = window._getRemitoLineas(p, r);
    lines.forEach(function(L){
      if (L.cantidad > 0) remByItem[L.itemIdx] = (remByItem[L.itemIdx] || 0) + L.cantidad;
    });
  });
  var prodByItem = {};
  var prods = (STATE.produccion || []).filter(function(x){ return x.ofId === p.id; });
  prods.forEach(function(pr){
    (pr.items || []).forEach(function(pi){
      var idx = -1;
      if (pi.itemId) idx = (p.items||[]).findIndex(function(it){ return it.itemId === pi.itemId; });
      if (idx === -1 && pi.diametro && pi.longitud) {
        idx = (p.items||[]).findIndex(function(it){ return N(it.diametro)===N(pi.diametro) && N(it.longitud)===N(pi.longitud); });
      }
      if (idx !== -1) prodByItem[idx] = (prodByItem[idx] || 0) + (N(pi.cantFab) || 0);
    });
  });
  var entries = [];
  Object.keys(remByItem).forEach(function(k){
    var idx = parseInt(k,10);
    var remQ = remByItem[k] || 0;
    var prodQ = prodByItem[idx] || 0;
    var diff = remQ - prodQ;
    if (diff > 0.01) entries.push({ idx: idx, cant: diff });
  });
  if (!entries.length) return;
  var mappedItems = [];
  var totalCant = 0, sumPeso = 0;
  entries.forEach(function(en){
    var it = p.items[en.idx];
    if (!it) return;
    var cantFab = en.cant;
    totalCant += cantFab;
    var pesoUnit = N(it.pesoUnitG) || 0;
    sumPeso += pesoUnit * cantFab;
    var papelKg = (N(it.papelKg)||0) * cantFab;
    var adhSecoKg = (N(it.adhSecoKg)||0) * cantFab;
    var pastaKg = (N(it.pastaTotalKg)||0) * cantFab;
    var fP = (N(it.gramajePrinc)||0)*(N(it.anchoPrinc)||0);
    var fR = ((N(it.gramajeRell)||0)*(N(it.anchoRell)||0))*(N(it.cantRelleno)||0);
    var fT = (N(it.gramajeTapa)||0)*(N(it.anchoTapa)||0);
    var sumF = fP + fR + fT || 1;
    mappedItems.push({
      itemId: it.itemId, diametro: it.diametro, longitud: it.longitud,
      cantFab: cantFab, papelKg: papelKg, adhSecoKg: adhSecoKg, pastaKg: pastaKg,
      kgPrinc: papelKg*(fP/sumF), kgRell: papelKg*(fR/sumF), kgTapa: papelKg*(fT/sumF),
      anchoPrinc: it.anchoPrinc, gramajePrinc: it.gramajePrinc,
      anchoRell: it.anchoRell, gramajeRell: it.gramajeRell, cantRelleno: it.cantRelleno,
      anchoTapa: it.anchoTapa, gramajeTapa: it.gramajeTapa
    });
  });
  if (!totalCant) return;
  var pesoProm = totalCant > 0 ? (sumPeso/totalCant) : 0;
  var lastRem = rems[rems.length - 1];
  STATE.produccion.push({
    id: uid('prod'), fecha: lastRem.fecha || today(),
    ofId: p.id, ofNumero: p.ordenNumero, presNumero: p.numero,
    cliente: p.clienteRazonSocial,
    cantidad: totalCant, pesoPromedio: pesoProm, items: mappedItems
  });
  save(['produccion']);
  if (typeof renderProduccion === 'function') renderProduccion();
};

window._setCompRemQty = function(presId, idx){
  var p = (STATE.presupuestos || []).find(function(x){ return x.id === presId; });
  if (!p || !p.items || !p.items[idx]) return;
  var presQ = N(p.items[idx].cantidad) || 0;
  var remQ = window._getUnidadesRemitidasPorItem(p, idx);
  var disp = Math.max(0, presQ - remQ);
  var el = document.getElementById('compRemQty_' + idx);
  if (el) el.value = disp;
};

window._restaurarValoresFacturaDefault = function(presId){
  var p = (STATE.presupuestos || []).find(function(x){ return x.id === presId; });
  if (!p) return;
  var anticipada = $('compFacAnticipada') ? $('compFacAnticipada').checked : false;
  var cantPres = window._getUnidadesPres(p);
  var cantFact = window._getUnidadesFacturadas(p);
  var impFact = window._getImporteFacturado(p);
  var tot = window._getTotalPresupuesto(p, anticipada);
  var pend = Math.max(0, tot.total - impFact);
  if ($('compFacItem')) $('compFacItem').value = 'AUTO';
  if ($('compFacUnit')) $('compFacUnit').value = '';
  if ($('compFacCant')) $('compFacCant').value = Math.max(0, cantPres - cantFact);
  if ($('compFacImporte')) $('compFacImporte').value = pend.toFixed(2);
};

window._onCompFacAnticipadaChange = function(presId){
  var p = (STATE.presupuestos || []).find(function(x){ return x.id === presId; });
  if (!p) return;
  var chk = $('compFacAnticipada');
  if (!chk) return;
  if (chk.checked) {
    document.querySelectorAll('.compFacRemCheck').forEach(function(c){ c.checked = false; });
  }
  window._restaurarValoresFacturaDefault(presId);
};

window._onCompRemCheckChange = function(presId){
  var p = (STATE.presupuestos || []).find(function(x){ return x.id === presId; });
  if (!p) return;
  var checks = document.querySelectorAll('.compFacRemCheck:checked');
  if (checks.length > 0) {
    if ($('compFacAnticipada') && $('compFacAnticipada').checked) {
      $('compFacAnticipada').checked = false;
    }
    var byItem = {};
    checks.forEach(function(ch){
      var r = (p.remitos || []).find(function(x){ return x.numero === ch.value; });
      if (!r) return;
      var lines = window._getRemitoLineas(p, r);
      lines.forEach(function(L){
        byItem[L.itemIdx] = (byItem[L.itemIdx] || 0) + L.cantidad;
      });
    });
    var lines = [];
    var keys = Object.keys(byItem);
    keys.forEach(function(k){ lines.push({ itemIdx: parseInt(k,10), cantidad: byItem[k] }); });
    var totalCant = lines.reduce(function(s,L){ return s + L.cantidad; }, 0);
    var calc = window._calcImporteFacturaLines(p, lines, window._getDescPct(p, false));
    if ($('compFacCant')) $('compFacCant').value = totalCant;
    if ($('compFacImporte')) $('compFacImporte').value = calc.total.toFixed(2);
    if ($('compFacItem')) $('compFacItem').value = 'AUTO';
    if ($('compFacUnit')) {
      if (keys.length === 1) {
        var _it = p.items[parseInt(keys[0], 10)];
        $('compFacUnit').value = _it ? (N(_it.precioVentaUnitario) || 0).toFixed(2) : '';
      } else {
        $('compFacUnit').value = '';
      }
    }
  } else {
    window._restaurarValoresFacturaDefault(presId);
  }
};

window._onCompFacItemChange = function(presId){
  var p = (STATE.presupuestos || []).find(function(x){ return x.id === presId; });
  if (!p) return;
  var sel = $('compFacItem');
  if (!sel) return;
  if (sel.value === 'AUTO') {
    window._onCompRemCheckChange(presId);
    return;
  }
  document.querySelectorAll('.compFacRemCheck').forEach(function(c){ c.checked = false; });
  if ($('compFacAnticipada') && $('compFacAnticipada').checked) {
    $('compFacAnticipada').checked = false;
  }
  var idx = parseInt(sel.value, 10);
  if (isNaN(idx) || !p.items || !p.items[idx]) return;
  var it = p.items[idx];
  var unit = N(it.precioVentaUnitario) || 0;
  if ($('compFacUnit')) $('compFacUnit').value = unit ? unit.toFixed(2) : '';
  var remQ = window._getUnidadesRemitidasPorItem(p, idx);
  var facQ = window._getUnidadesFacturadasPorItem(p, idx);
  var pend = Math.max(0, remQ - facQ);
  var cant = pend > 0 ? pend : (remQ || N(it.cantidad) || 0);
  if ($('compFacCant')) $('compFacCant').value = cant;
  window._onCompFacCantChange(presId);
};

window._onCompFacUnitChange = function(presId){
  window._onCompFacCantChange(presId);
};

window._onCompFacCantChange = function(presId){
  var p = (STATE.presupuestos || []).find(function(x){ return x.id === presId; });
  if (!p) return;
  var anticipada = $('compFacAnticipada') ? $('compFacAnticipada').checked : false;
  var cant = parseInt($('compFacCant') ? $('compFacCant').value : 0, 10) || 0;
  var unit = N($('compFacUnit') ? $('compFacUnit').value : 0);
  var sel = $('compFacItem');
  var selVal = sel ? sel.value : 'AUTO';
  var ivaPct = p.ivaPct !== undefined ? N(p.ivaPct) : 21;
  var descPct = window._getDescPct(p, anticipada);

  if (selVal !== 'AUTO') {
    var idx = parseInt(selVal, 10);
    if (!isNaN(idx) && p.items && p.items[idx]) {
      var u = unit > 0 ? unit : (N(p.items[idx].precioVentaUnitario) || 0);
      var tot = cant * u * (1 - descPct/100) * (1 + ivaPct/100);
      if ($('compFacImporte')) $('compFacImporte').value = (Math.round(tot*100)/100).toFixed(2);
      return;
    }
  }

  if (unit > 0 && cant > 0) {
    var tot2 = cant * unit * (1 - descPct/100) * (1 + ivaPct/100);
    if ($('compFacImporte')) $('compFacImporte').value = (Math.round(tot2*100)/100).toFixed(2);
    return;
  }

  var cantPres = window._getUnidadesPres(p);
  if (cantPres > 0 && cant > 0) {
    var totPres = window._getTotalPresupuesto(p, anticipada);
    var prop = totPres.total * (cant / cantPres);
    if (anticipada) {
      var impFact = window._getImporteFacturado(p);
      prop = Math.max(0, totPres.total - impFact);
    }
    if ($('compFacImporte')) $('compFacImporte').value = (Math.round(prop*100)/100).toFixed(2);
  }
};

window.abrirModalComprobantes = function(presId){
  var p = (STATE.presupuestos || []).find(function(x){ return x.id === presId; });
  if (!p) return;
  p.remitos = p.remitos || [];
  p.facturas = p.facturas || [];
  var old = document.getElementById('modalComprobantesBg');
  if (old) old.remove();
  window._comprobantesModalCSS();

  var cantPres = window._getUnidadesPres(p);
  var cantRem = p.remitos.reduce(function(s,r){ return s + window._getRemitoTotalCant(p, r); }, 0);
  var cantProd = (STATE.produccion || []).filter(function(x){ return x.ofId === p.id; }).reduce(function(s,x){ return s + (N(x.cantidad) || 0); }, 0);
  var cantFact = window._getUnidadesFacturadas(p);
  var impFact = window._getImporteFacturado(p);
  var porFacturar = Math.max(0, cantPres - cantFact);

  var totBase = window._getTotalPresupuesto(p, false);
  var totAntic = window._getTotalPresupuesto(p, true);
  var pendBase = Math.max(0, totBase.total - impFact);

  var resumenItemsHtml = '';
  if ((p.items || []).length) {
    resumenItemsHtml = '<div style="font-size:12px;font-weight:800;color:#334155;margin-bottom:4px;">Detalle por tubo</div>' +
      '<table class="paper-table" style="margin-bottom:10px;"><thead><tr><th>Tubo</th><th class="num">Presup.</th><th class="num">Remitido</th><th class="num">Facturado</th><th class="num">Pend. Remitir</th><th class="num">P. Unit.</th></tr></thead><tbody>';
    (p.items || []).forEach(function(it, idx){
      var presQ = N(it.cantidad) || 0;
      var remQ = window._getUnidadesRemitidasPorItem(p, idx);
      var facQ = window._getUnidadesFacturadasPorItem(p, idx);
      resumenItemsHtml += '<tr>' +
        '<td><b>' + esc(window._getItemDesc(it)) + '</b><br/><span style="font-size:10px;color:#64748b;">Cód: ' + esc(it.codigo || '—') + '</span></td>' +
        '<td class="num">' + presQ.toLocaleString('es-AR') + '</td>' +
        '<td class="num" style="color:#15803d">' + remQ.toLocaleString('es-AR') + '</td>' +
        '<td class="num" style="color:#b45309">' + facQ.toLocaleString('es-AR') + '</td>' +
        '<td class="num">' + Math.max(0, presQ - remQ).toLocaleString('es-AR') + '</td>' +
        '<td class="num">' + money(N(it.precioVentaUnitario) || 0) + '</td>' +
      '</tr>';
    });
    resumenItemsHtml += '</tbody></table>';
  }

  var remHtml = p.remitos.length ? p.remitos.map(function(r){
    var lines = window._getRemitoLineas(p, r);
    var linesHtml = lines.map(function(L){
      return 'Ø' + L.item.diametro + '×' + L.item.longitud + ': ' + L.cantidad.toLocaleString('es-AR') + ' u.';
    }).join('<br/>');
    var totalQ = lines.reduce(function(s,L){ return s + L.cantidad; }, 0);
    return '<tr><td><b>' + esc(r.numero) + '</b></td><td>' + formatoFecha(r.fecha) + '</td>' +
      '<td style="font-size:11px;">' + linesHtml + '<br/><b>Total: ' + totalQ.toLocaleString('es-AR') + ' u.</b></td>' +
      '<td>' + esc(r.transporte||'—') + ' <span style="font-size:10px;color:#64748b">' + esc(r.obs||'') + '</span></td>' +
      '<td><button class="btn btn-danger btn-sm" onclick="eliminarRemitoComprobante(\'' + p.id + '\',\'' + r.id + '\')"><i class="fa-solid fa-trash"></i></button></td></tr>';
  }).join('') : '<tr><td colspan="5" class="empty">Sin remitos cargados.</td></tr>';

  var facHtml = p.facturas.length ? p.facturas.map(function(f){
    var cantTxt = f.cantidad ? (N(f.cantidad).toLocaleString('es-AR') + ' u.') : '';
    var detItems = (f.items && f.items.length) ? f.items.map(function(fi){
      var it = (p.items || [])[fi.itemIdx];
      return (it ? window._getItemDesc(it) : 'Ítem') + ' x ' + (N(fi.cantidad)||0);
    }).join('<br/>') : '';
    return '<tr><td><b>' + esc(f.tipo + ' ' + f.numero) + '</b></td><td>' + formatoFecha(f.fecha) + '</td>' +
      '<td>' + esc(cantTxt) + (detItems ? '<br/><span style="font-size:10px;color:#64748b">' + detItems + '</span>' : '') + '</td>' +
      '<td class="num">' + money(f.importe) + '</td>' +
      '<td>' + (f.anticipada ? '<span class="badge badge-amber">Anticipo</span> ' : '') + esc((f.remitos||[]).join(', ')) + '</td>' +
      '<td><button class="btn btn-danger btn-sm" onclick="eliminarFacturaComprobante(\'' + p.id + '\',\'' + f.id + '\')"><i class="fa-solid fa-trash"></i></button></td></tr>';
  }).join('') : '<tr><td colspan="6" class="empty">Sin facturas cargadas (venta interna sin factura/remito).</td></tr>';

  var remFormRows = (p.items || []).map(function(it, idx){
    var presQ = N(it.cantidad) || 0;
    var remQ = window._getUnidadesRemitidasPorItem(p, idx);
    var disp = Math.max(0, presQ - remQ);
    return '<tr>' +
      '<td>' + esc(window._getItemDesc(it)) + '</td>' +
      '<td class="num">' + presQ.toLocaleString('es-AR') + '</td>' +
      '<td class="num">' + remQ.toLocaleString('es-AR') + '</td>' +
      '<td class="num">' + disp.toLocaleString('es-AR') + '</td>' +
      '<td><input id="compRemQty_' + idx + '" type="number" min="0" max="' + disp + '" value="0" style="width:90px;"/> ' +
      '<button type="button" class="btn btn-secondary btn-sm" onclick="window._setCompRemQty(\'' + p.id + '\',' + idx + ')" style="font-size:10px;padding:2px 6px;">Máx</button></td>' +
    '</tr>';
  }).join('');

  var facItemOptions = '<option value="AUTO">— Según remitos seleccionados / Varios —</option>' +
    (p.items || []).map(function(it, idx){
      var remQ = window._getUnidadesRemitidasPorItem(p, idx);
      var facQ = window._getUnidadesFacturadasPorItem(p, idx);
      var pendFact = Math.max(0, remQ - facQ);
      return '<option value="' + idx + '">' + esc(window._getItemDesc(it)) + ' — ' + money(N(it.precioVentaUnitario)||0) + ' (Remit: ' + remQ + ' | Pend: ' + pendFact + ')</option>';
    }).join('');

  var remChecks = p.remitos.length ? p.remitos.map(function(r){
    var lines = window._getRemitoLineas(p, r);
    var totalQ = lines.reduce(function(s,L){ return s + L.cantidad; }, 0);
    var linesTxt = lines.map(function(L){ return 'Ø' + L.item.diametro + '×' + L.item.longitud + ' x ' + L.cantidad + 'u.'; }).join(', ');
    return '<label class="compCheckRow">' +
      '<input type="checkbox" class="compFacRemCheck" value="' + esc(r.numero) + '" onchange="window._onCompRemCheckChange(\'' + p.id + '\')"/> ' +
      '<span><b>' + esc(r.numero) + '</b> (' + totalQ + ' u. · ' + esc(linesTxt) + ')</span></label>';
  }).join('') : '<span style="font-size:11px;color:#64748b;">No hay remitos cargados.</span>';

  var div = document.createElement('div');
  div.id = 'modalComprobantesBg';
  div.className = 'modal-bg';
  div.style.zIndex = '9998';
  div.innerHTML = '<div class="modal" style="width: 920px; max-width: 96vw; max-height: 92vh; overflow:auto;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
      '<div><div style="font-size:15px;font-weight:800;color:#0f172a;">Comprobantes · ' + esc(p.numero) + ' / ' + esc(p.ordenNumero||'') + '</div>' +
      '<div style="font-size:11px;color:#64748b;">' + esc(p.clienteRazonSocial) + '</div></div>' +
      '<button class="btn btn-secondary btn-sm" onclick="document.getElementById(\'modalComprobantesBg\').remove()">Cerrar</button>' +
    '</div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;font-size:11px;">' +
      '<span class="badge badge-gray">Presupuestado: ' + cantPres.toLocaleString('es-AR') + ' u.</span>' +
      '<span class="badge badge-blue">Producido: ' + cantProd.toLocaleString('es-AR') + ' u.</span>' +
      '<span class="badge badge-green">Remitido: ' + cantRem.toLocaleString('es-AR') + ' u.</span>' +
      '<span class="badge badge-amber">Facturado: ' + cantFact.toLocaleString('es-AR') + ' u. (' + money(impFact) + ')</span>' +
      '<span class="badge badge-gray">Por facturar: ' + porFacturar.toLocaleString('es-AR') + ' u.</span>' +
    '</div>' +
    resumenItemsHtml +
    '<div style="font-size:12px;font-weight:800;color:#334155;margin-bottom:4px;">REMITOS (entregas parciales o totales)</div>' +
    '<table class="paper-table" style="margin-bottom:6px;"><thead><tr><th>N° Remito</th><th>Fecha</th><th>Detalle tubos</th><th>Transporte / Obs.</th><th></th></tr></thead><tbody>' + remHtml + '</tbody></table>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr 1.4fr;gap:6px;margin-bottom:6px;">' +
      '<div><label>N° Remito</label><input id="compRemNro" placeholder="Ej: R-0001"/></div>' +
      '<div><label>Fecha</label><input id="compRemFecha" type="date" value="' + today() + '"/></div>' +
      '<div><label>Transporte / Quién retira</label><input id="compRemTransp" placeholder="Opcional"/></div>' +
    '</div>' +
    '<div style="margin-bottom:6px;"><label>Observaciones remito</label><input id="compRemObs" placeholder="Opcional"/></div>' +
    '<div style="font-size:11px;font-weight:700;color:#475569;margin:6px 0 3px;">Tubos entregados en este remito</div>' +
    '<table class="paper-table" style="margin-bottom:8px;"><thead><tr><th>Tubo</th><th class="num">Presup.</th><th class="num">Remitido</th><th class="num">Disponible</th><th>Entregar ahora</th></tr></thead><tbody>' +
      (remFormRows || '<tr><td colspan="5" class="empty">Sin ítems en el presupuesto.</td></tr>') +
    '</tbody></table>' +
    '<button class="btn btn-primary btn-sm" onclick="guardarRemitoComprobante(\'' + p.id + '\')"><i class="fa-solid fa-plus"></i> Agregar Remito (sincroniza Producción)</button>' +
    '<div style="border-top:1px solid #e2e8f0;margin:14px 0 10px;"></div>' +
    '<div style="font-size:12px;font-weight:800;color:#334155;margin-bottom:4px;">FACTURAS (A / B · parciales o totales)</div>' +
    '<div style="font-size:11px;color:#475569;margin-bottom:6px;background:#f8fafc;padding:6px 8px;border-radius:6px;border:1px solid #e2e8f0;">' +
      '<b>Total presupuesto:</b> ' + money(totBase.total) +
      ' &nbsp;·&nbsp; <b>Con 5% anticipo:</b> ' + money(totAntic.total) +
      ' &nbsp;·&nbsp; <b>Ya facturado:</b> ' + money(impFact) +
      ' &nbsp;·&nbsp; <b>Pendiente base:</b> ' + money(pendBase) +
    '</div>' +
    '<table class="paper-table" style="margin-bottom:6px;"><thead><tr><th>Factura</th><th>Fecha</th><th>Detalle / Cant.</th><th class="num">Importe</th><th>Remitos / Tipo</th><th></th></tr></thead><tbody>' + facHtml + '</tbody></table>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr 1.4fr;gap:6px;margin-bottom:8px;">' +
      '<div><label>Tipo</label><select id="compFacTipo"><option value="A">Factura A</option><option value="B">Factura B</option></select></div>' +
      '<div><label>Número</label><input id="compFacNro" placeholder="0001-00001234"/></div>' +
      '<div><label>Fecha</label><input id="compFacFecha" type="date" value="' + today() + '"/></div>' +
      '<div><label>Tubo / Concepto</label><select id="compFacItem" onchange="window._onCompFacItemChange(\'' + p.id + '\')">' + facItemOptions + '</select></div>' +
    '</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:6px;margin-bottom:6px;">' +
      '<div><label>Cant. facturada (u.)</label><input id="compFacCant" type="number" value="' + porFacturar + '" oninput="window._onCompFacCantChange(\'' + p.id + '\')"/></div>' +
      '<div><label>Precio unitario ($)</label><input id="compFacUnit" type="number" step="0.01" value="" placeholder="Auto" oninput="window._onCompFacUnitChange(\'' + p.id + '\')"/></div>' +
      '<div><label>Importe total</label><input id="compFacImporte" type="number" step="0.01" value="' + pendBase.toFixed(2) + '"/></div>' +
      '<div><label>CAE (opcional)</label><input id="compFacCae"/></div>' +
    '</div>' +
    '<div style="font-size:10px;color:#64748b;margin-bottom:6px;">Al tildar Pago Anticipado se aplica 5% de descuento (si el presupuesto no tiene otro descuento) y se resta lo ya facturado.</div>' +
    '<label class="compCheckRow" style="margin-bottom:8px;">' +
      '<input id="compFacAnticipada" type="checkbox" onchange="window._onCompFacAnticipadaChange(\'' + p.id + '\')"/> <span>Pago anticipado (no suma Producción hasta remito y aplica 5% desc.)</span>' +
    '</label>' +
    '<div style="margin-bottom:8px;"><label>Remitos asociados a esta factura (tildalos para calcular el importe)</label><div style="margin-top:4px;">' + remChecks + '</div></div>' +
    '<button class="btn btn-primary btn-sm" onclick="guardarFacturaComprobante(\'' + p.id + '\')"><i class="fa-solid fa-plus"></i> Guardar Factura</button>' +
  '</div>';
  document.body.appendChild(div);
};

window.guardarRemitoComprobante = function(presId){
  var p = (STATE.presupuestos || []).find(function(x){ return x.id === presId; });
  if (!p) return;
  var nro = ($('compRemNro').value || '').trim();
  var fecha = $('compRemFecha').value || today();
  var transp = ($('compRemTransp').value || '').trim();
  var obs = ($('compRemObs').value || '').trim();
  if (!nro) return toast('Ingresá N° de remito', 'err');

  var lines = [];
  (p.items || []).forEach(function(it, idx){
    var el = document.getElementById('compRemQty_' + idx);
    var q = el ? (parseInt(el.value, 10) || 0) : 0;
    if (q > 0) {
      lines.push({
        itemIdx: idx, itemId: it.itemId, codigo: it.codigo,
        descripcion: window._getItemDesc(it), cantidad: q
      });
    }
  });
  if (!lines.length) return toast('Ingresá cantidad entregada de al menos un tubo', 'err');

  var totalCant = lines.reduce(function(s,L){ return s + L.cantidad; }, 0);
  p.remitos = p.remitos || [];
  p.remitos.push({
    id: uid('rem'), numero: nro, fecha: fecha,
    items: lines, cantidad: totalCant,
    descripcion: lines.map(function(L){ return L.descripcion + ' x ' + L.cantidad; }).join(' | '),
    transporte: transp, obs: obs
  });

  window.sincronizarProduccionRemitos(p);
  save(['presupuestos', 'produccion']);
  window.abrirModalComprobantes(presId);
  if (typeof window.renderFinComprobantes === 'function') window.renderFinComprobantes();
  if (typeof renderFinCobrar === 'function') renderFinCobrar();
  if (typeof renderFinanzas === 'function') renderFinanzas();
  if (typeof renderOF === 'function') renderOF();
  toast('Remito guardado y sincronizado con Producción', 'ok');
};

window.eliminarRemitoComprobante = function(presId, remId){
  var p = (STATE.presupuestos || []).find(function(x){ return x.id === presId; });
  if (!p) return;
  if (!confirm('¿Eliminar este remito? (No borra la producción ya registrada)')) return;
  p.remitos = (p.remitos || []).filter(function(r){ return r.id !== remId; });
  save(['presupuestos']);
  window.abrirModalComprobantes(presId);
  if (typeof window.renderFinComprobantes === 'function') window.renderFinComprobantes();
  if (typeof renderFinCobrar === 'function') renderFinCobrar();
};

window.guardarFacturaComprobante = function(presId){
  var p = (STATE.presupuestos || []).find(function(x){ return x.id === presId; });
  if (!p) return;
  var tipo = $('compFacTipo').value || 'A';
  var nro = ($('compFacNro').value || '').trim();
  var fecha = $('compFacFecha').value || today();
  var facItemVal = $('compFacItem') ? $('compFacItem').value : 'AUTO';
  var cant = parseInt($('compFacCant').value, 10) || 0;
  var importe = N($('compFacImporte').value);
  var cae = ($('compFacCae').value || '').trim();
  var anticipada = $('compFacAnticipada') ? $('compFacAnticipada').checked : false;
  var rems = [];
  document.querySelectorAll('.compFacRemCheck:checked').forEach(function(ch){ rems.push(ch.value); });
  if (!nro) return toast('Ingresá número de factura', 'err');
  if (!(importe > 0)) return toast('Ingresá importe válido', 'err');

  var itemsBreakdown = [];
  if (facItemVal !== 'AUTO') {
    var idx = parseInt(facItemVal, 10);
    if (!isNaN(idx) && p.items && p.items[idx]) {
      var _unitUI = N($('compFacUnit') ? $('compFacUnit').value : 0);
      itemsBreakdown.push({
        itemIdx: idx, cantidad: cant,
        precioUnitario: _unitUI > 0 ? _unitUI : (N(p.items[idx].precioVentaUnitario) || 0),
        descripcion: window._getItemDesc(p.items[idx])
      });
    }
  } else if (rems.length) {
    var byItem = {};
    rems.forEach(function(num){
      var r = (p.remitos || []).find(function(x){ return x.numero === num; });
      if (!r) return;
      var lines = window._getRemitoLineas(p, r);
      lines.forEach(function(L){
        byItem[L.itemIdx] = (byItem[L.itemIdx] || 0) + L.cantidad;
      });
    });
    Object.keys(byItem).forEach(function(k){
      var idx2 = parseInt(k,10);
      var it = (p.items || [])[idx2];
      if (it) itemsBreakdown.push({
        itemIdx: idx2, cantidad: byItem[k],
        precioUnitario: N(it.precioVentaUnitario) || 0,
        descripcion: window._getItemDesc(it)
      });
    });
  } else if (cant > 0 && (p.items || []).length) {
    var cantPres = window._getUnidadesPres(p) || 1;
    var restCant = cant;
    (p.items || []).forEach(function(it, idx3){
      var share = Math.round(cant * ((N(it.cantidad) || 0) / cantPres));
      if (idx3 === p.items.length - 1) share = restCant;
      if (share > 0) {
        itemsBreakdown.push({
          itemIdx: idx3, cantidad: share,
          precioUnitario: N(it.precioVentaUnitario) || 0,
          descripcion: window._getItemDesc(it)
        });
        restCant -= share;
      }
    });
  }

  p.facturas = p.facturas || [];
  p.facturas.push({
    id: uid('fac'), tipo: tipo, numero: nro, fecha: fecha,
    cantidad: cant, importe: importe, cae: cae, anticipada: anticipada,
    remitos: rems, items: itemsBreakdown
  });
  save(['presupuestos']);
  window.abrirModalComprobantes(presId);
  if (typeof window.renderFinComprobantes === 'function') window.renderFinComprobantes();
  if (typeof renderFinCobrar === 'function') renderFinCobrar();
  if (typeof renderFinanzas === 'function') renderFinanzas();
  toast('Factura guardada', 'ok');
};

window.eliminarFacturaComprobante = function(presId, facId){
  var p = (STATE.presupuestos || []).find(function(x){ return x.id === presId; });
  if (!p) return;
  if (!confirm('¿Eliminar esta factura?')) return;
  p.facturas = (p.facturas || []).filter(function(f){ return f.id !== facId; });
  save(['presupuestos']);
  window.abrirModalComprobantes(presId);
  if (typeof window.renderFinComprobantes === 'function') window.renderFinComprobantes();
  if (typeof renderFinCobrar === 'function') renderFinCobrar();
  if (typeof renderFinanzas === 'function') renderFinanzas();
};

window.renderFinComprobantes = function(){
  try {
    var cont = $('finComprobantesLista');
    if (!cont) return;
    var list = (STATE.presupuestos || []).filter(function(p){ return !p.archivado && !p.esStock; });
    if (!list.length) { cont.innerHTML = '<div class="empty">Sin presupuestos activos.</div>'; return; }
    var rowsHtml = list.map(function(p){
      var cantPres = window._getUnidadesPres(p);
      var rems = p.remitos || [];
      var cantRem = rems.reduce(function(s,r){ return s + window._getRemitoTotalCant(p, r); }, 0);
      var facs = p.facturas || [];
      var cantFac = window._getUnidadesFacturadas(p);
      var impFac = window._getImporteFacturado(p);
      var fullPorItem = (p.items || []).length > 0 && (p.items || []).every(function(it, idx){
        return window._getUnidadesFacturadasPorItem(p, idx) >= (N(it.cantidad) || 0) - 1;
      });
      var estado = '';
      var badgeCls = 'badge-gray';
      if (facs.length && (fullPorItem || cantFac >= cantPres - 1)) { estado = 'Facturado completo'; badgeCls = 'badge-green'; }
      else if (facs.length) { estado = 'Facturado parcial (' + cantFac.toLocaleString('es-AR') + '/' + cantPres.toLocaleString('es-AR') + ' u.)'; badgeCls = 'badge-amber'; }
      else if (rems.length) { estado = 'Con remito, sin factura'; badgeCls = 'badge-blue'; }
      else { estado = 'Venta interna (sin factura ni remito)'; }
      return '<tr>' +
        '<td><b>' + esc(p.numero) + '</b><br/><span style="font-size:10px;color:#64748b">' + esc(p.ordenNumero || '') + '</span></td>' +
        '<td>' + esc(p.clienteRazonSocial) + '</td>' +
        '<td>' + formatoFecha(p.fecha) + '</td>' +
        '<td class="num">' + cantPres.toLocaleString('es-AR') + '</td>' +
        '<td class="num">' + cantRem.toLocaleString('es-AR') + ' (' + rems.length + ' rem.)</td>' +
        '<td class="num">' + (cantFac ? cantFac.toLocaleString('es-AR') + ' u.<br/><span style="font-size:10px;color:#64748b">' + money(impFac) + '</span>' : '—') + '</td>' +
        '<td><span class="badge ' + badgeCls + '">' + esc(estado) + '</span></td>' +
        '<td><button class="btn btn-primary btn-sm" onclick="abrirModalComprobantes(\'' + p.id + '\')"><i class="fa-solid fa-file-invoice"></i> Cargar / Ver</button></td>' +
      '</tr>';
    }).join('');
    cont.innerHTML = '<table class="paper-table"><thead><tr><th>Documento / OF</th><th>Cliente</th><th>Fecha</th><th class="num">Presup.</th><th class="num">Remitido</th><th class="num">Facturado</th><th>Estado</th><th>Acción</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>';
  } catch(err) {
    console.error('Error renderFinComprobantes:', err);
  }
};

document.addEventListener('click', function(e){
  var btn = e.target && e.target.closest ? e.target.closest('#finSubTabs button[data-fintab="comprobantes"]') : null;
  if (btn) { setTimeout(function(){ if (typeof window.renderFinComprobantes === 'function') window.renderFinComprobantes(); }, 30); }
});
// ===== FIN MÓDULO COMPROBANTES =====