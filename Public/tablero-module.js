// ===== MÓDULO TABLERO FINANCIERO + ENTREGAS INTERNAS =====
(function(){
  function N2(v){ return (typeof N === 'function') ? N(v) : (Number(v)||0); }
  function money2(v){ return (typeof money === 'function') ? money(v) : ('$' + (Number(v)||0).toLocaleString('es-AR')); }
  function esc2(s){ return (typeof esc === 'function') ? esc(s) : String(s==null?'':s); }
  function getState(){ return (typeof STATE !== 'undefined') ? STATE : null; }
  function mesKeyActual(){ return (typeof today === 'function') ? today().slice(0,7) : new Date().toISOString().slice(0,7); }

  function getItemsPres(p){ return (p && Array.isArray(p.items)) ? p.items : []; }
  function getDescPct(p){ return N2(p && p.descuentoPct) || 0; }
  function getIvaPct(p){ return (p && p.ivaPct !== undefined) ? N2(p.ivaPct) : 21; }

  function getRemitoLineas(p, r){
    if (typeof window._getRemitoLineas === 'function') return window._getRemitoLineas(p, r);
    var lines = [];
    if (!p || !p.items) return lines;
    if (r && Array.isArray(r.items)) {
      r.items.forEach(function(x){
        var idx = parseInt(x.itemIdx,10);
        if (!isNaN(idx) && p.items[idx]) lines.push({itemIdx: idx, cantidad: N2(x.cantidad), item: p.items[idx]});
      });
      return lines;
    }
    var idx2 = (r && r.itemIdx !== undefined) ? parseInt(r.itemIdx,10) : 0;
    if (isNaN(idx2) || !p.items[idx2]) idx2 = 0;
    if (p.items[idx2]) lines.push({itemIdx: idx2, cantidad: N2(r && r.cantidad), item: p.items[idx2]});
    return lines;
  }

  function getEntregaInternaLineas(p, e){
    var lines = [];
    if (!p || !p.items || !e || !Array.isArray(e.items)) return lines;
    e.items.forEach(function(x){
      var idx = parseInt(x.itemIdx,10);
      if (!isNaN(idx) && p.items[idx]) lines.push({itemIdx: idx, cantidad: N2(x.cantidad), item: p.items[idx]});
    });
    return lines;
  }

  function allDeliveriesLinesInMonth(p, mesKey){
    var lines = [];
    (p.remitos || []).forEach(function(r){
      if ((r.fecha||'').slice(0,7) === mesKey) {
        getRemitoLineas(p,r).forEach(function(L){ lines.push({itemIdx:L.itemIdx, cantidad:L.cantidad, item:L.item}); });
      }
    });
    (p.entregasInternas || []).forEach(function(e){
      if ((e.fecha||'').slice(0,7) === mesKey) {
        getEntregaInternaLineas(p,e).forEach(function(L){ lines.push({itemIdx:L.itemIdx, cantidad:L.cantidad, item:L.item}); });
      }
    });
    return lines;
  }

  function ventasYCostoEntregadosMes(mesKey){
    var st = getState(); if (!st) return {ventas:0, costo:0, kg:0, unidades:0};
    var ventas=0, costo=0, kg=0, unidades=0;
    (st.presupuestos||[]).forEach(function(p){
      if (p.esStock) return;
      var descPct = getDescPct(p);
      var lines = allDeliveriesLinesInMonth(p, mesKey);
      lines.forEach(function(L){
        var it = L.item;
        if (!it) return;
        var cant = N2(L.cantidad);
        if (cant <= 0) return;
        var pu = N2(it.precioVentaUnitario) || (N2(it.precioVentaTotal) / (N2(it.cantidad)||1));
        var cv = N2(it.costoVariableUnit) || (N2(it.costoVariableTotal) / (N2(it.cantidad)||1));
        ventas += cant * pu * (1 - descPct/100);
        costo += cant * cv;
        kg += cant * (N2(it.pesoUnitG) || 0) / 1000;
        unidades += cant;
      });
    });
    return {ventas: ventas, costo: costo, kg: kg, unidades: unidades};
  }

  function facturadoMes(mesKey){
    var st=getState(); var sum=0;
    (st && st.presupuestos || []).forEach(function(p){
      if (p.esStock) return;
      (p.facturas||[]).forEach(function(f){ if ((f.fecha||'').slice(0,7)===mesKey) sum += N2(f.importe); });
    });
    return sum;
  }

  function totalGFMes(mesKey){
    var st=getState(); if (!st) return 0;
    var hist = (st.config && st.config.gastosFijosHistorial) || {};
    if (hist[mesKey] && hist[mesKey].total !== undefined) return N2(hist[mesKey].total);
    if (mesKey === mesKeyActual()) {
      var ids = ['gfAlq','gfExp','gfCon','gfSue','gfArca','gfRen','gfMun','gfPre','gfEpec','gfPro'];
      var sum = 0;
      ids.forEach(function(id){ var el=document.getElementById(id); if (el) sum += N2(el.value); });
      if (sum > 0) return sum;
    }
    return 0;
  }

  function flujoCajaMes(mesKey){
    var st=getState(); if (!st) return {ing:0, egr:0, neto:0};
    var ing=0, egr=0;
    (st.movBancos||[]).forEach(function(m){
      if ((m.fecha||'').slice(0,7)!==mesKey) return;
      var imp = N2(m.importe);
      if (m.tipo === 'ingreso') ing += imp;
      else if (m.tipo === 'egreso' || m.tipo === 'ajuste') egr += imp;
    });
    return {ing:ing, egr:egr, neto: ing-egr};
  }

  function saldoBancosTotal(){
    var st=getState(); if (!st) return 0;
    if (typeof window.saldoCuenta === 'function') {
      return (st.bancos||[]).reduce(function(s,b){ return s + N2(window.saldoCuenta(b.id)); }, 0);
    }
    return (st.bancos||[]).reduce(function(s,b){ return s + (N2(b.saldo)||0); }, 0);
  }

  function cuentasPorCobrarTotal(){
    var st=getState(); if (!st) return 0;
    var total=0;
    (st.presupuestos||[]).filter(function(p){ return !p.archivado && !p.esStock; }).forEach(function(p){
      var ivaPct = getIvaPct(p); var descPct = getDescPct(p);
      var subtotalBase = (p.items||[]).reduce(function(s,x){ return s + N2(x.precioVentaTotal); }, 0);
      var totFact = (typeof window.obtenerTotalFacturadoPres === 'function') ? window.obtenerTotalFacturadoPres(p) : null;
      var totalDoc = (totFact !== null && totFact > 0) ? totFact : (subtotalBase * (1 - descPct/100) * (1 + ivaPct/100));
      var cob = (typeof window.cobradoDocumento === 'function') ? window.cobradoDocumento(p.id) : 0;
      var pend = Math.max(0, totalDoc - cob);
      if (pend > 0.10) total += pend;
    });
    return total;
  }

  function cuentasPorPagarTotal(){
    var st=getState(); if (!st) return 0;
    return (st.obligaciones||[]).reduce(function(s,o){ return s + Math.max(0, N2(o.importe) - (N2(o.pagado)||0)); }, 0);
  }

  function stockKgAprox(){
    var st=getState(); if (!st) return 0;
    var prodKg=0;
    (st.produccion||[]).forEach(function(pr){
      var cant = N2(pr.cantidad); var pp = N2(pr.pesoPromedio);
      if (pp > 0) prodKg += cant * pp / 1000;
      else (pr.items||[]).forEach(function(it){ prodKg += (N2(it.papelKg)+N2(it.adhSecoKg)); });
    });
    var entKg=0;
    (st.presupuestos||[]).forEach(function(p){
      if (p.esStock) return;
      (p.remitos||[]).forEach(function(r){ getRemitoLineas(p,r).forEach(function(L){ entKg += N2(L.cantidad) * (N2(L.item && L.item.pesoUnitG)||0) / 1000; }); });
      (p.entregasInternas||[]).forEach(function(e){ getEntregaInternaLineas(p,e).forEach(function(L){ entKg += N2(L.cantidad) * (N2(L.item && L.item.pesoUnitG)||0) / 1000; }); });
    });
    return Math.max(0, prodKg - entKg);
  }

  function echeqsCarteraTotal(){
    var st=getState(); if (!st) return 0;
    if (typeof window.totalEcheqPorEstado === 'function') return window.totalEcheqPorEstado('en_cartera') + window.totalEcheqPorEstado('depositado');
    return (st.echeqs||[]).filter(function(e){ return e.estado==='en_cartera' || e.estado==='depositado'; }).reduce(function(s,e){ return s + N2(e.importe); }, 0);
  }

  function ensureTableroUI(){
    var tabs = document.getElementById('finSubTabs');
    if (!tabs) return;
    var btn = tabs.querySelector('button[data-fintab="tablero"]');
    if (!btn) {
      btn = document.createElement('button');
      btn.className = 'tab';
      btn.dataset.fintab = 'tablero';
      btn.innerHTML = '<i class="fa-solid fa-chart-pie"></i> Rentabilidad / Tablero';
      tabs.appendChild(btn);
    }
    var tabFin = document.getElementById('tab-finanzas');
    if (!tabFin) return;
    var panel = document.getElementById('finsub-tablero');
    if (!panel) {
      panel = document.createElement('div');
      panel.className = 'fin-sub';
      panel.id = 'finsub-tablero';
      panel.style.display = 'none';
      var subs = tabFin.querySelectorAll('.fin-sub');
      if (subs.length) subs[subs.length-1].parentNode.appendChild(panel);
      else tabFin.appendChild(panel);
    }
    if (!btn.__tableroHooked) {
      btn.addEventListener('click', function(e){
        e.preventDefault(); e.stopPropagation();
        var allSubs = tabFin.querySelectorAll('.fin-sub');
        allSubs.forEach(function(x){ x.style.display = 'none'; });
        var allTabs = tabs.querySelectorAll('button[data-fintab]');
        allTabs.forEach(function(x){ x.classList.remove('active'); });
        btn.classList.add('active');
        panel.style.display = 'block';
        renderTablero();
      });
      btn.__tableroHooked = true;
    }
    tabs.querySelectorAll('button[data-fintab]').forEach(function(b){
      if (b.dataset.fintab === 'tablero') return;
      if (!b.__tableroHideHooked) {
        b.addEventListener('click', function(){ var pnl = document.getElementById('finsub-tablero'); if (pnl) pnl.style.display = 'none'; });
        b.__tableroHideHooked = true;
      }
    });
    if (!tabs.__tableroGlobalHooked) {
      tabs.addEventListener('click', function(e){
        var b = e.target.closest('button[data-fintab]');
        if (b && b.dataset.fintab !== 'tablero') { var pnl=document.getElementById('finsub-tablero'); if (pnl) pnl.style.display='none'; }
      });
      tabs.__tableroGlobalHooked = true;
    }
  }

  window.renderTablero = function(){
    ensureTableroUI();
    var panel = document.getElementById('finsub-tablero');
    if (!panel) return;
    var mesKey = mesKeyActual();
    var vc = ventasYCostoEntregadosMes(mesKey);
    var gf = totalGFMes(mesKey);
    var fc = flujoCajaMes(mesKey);
    var cxc = cuentasPorCobrarTotal();
    var cxp = cuentasPorPagarTotal();
    var stock = stockKgAprox();
    var fact = facturadoMes(mesKey);
    var ech = echeqsCarteraTotal();
    var saldo = saldoBancosTotal();
    var margen = vc.ventas - vc.costo;
    var resOp = margen - gf;
    var contribKg = vc.kg > 0 ? margen / vc.kg : 0;
    var peKg = (gf > 0 && contribKg > 0) ? gf / contribKg : 0;
    var avance = peKg > 0 ? (vc.kg / peKg) * 100 : 0;
    var estado = '-'; var color = '#94a3b8';
    if (vc.kg > 0 && peKg > 0) {
      if (avance >= 100) { estado='Superado'; color='#15803d'; }
      else if (avance >= 70) { estado='Cerca'; color='#0369a1'; }
      else if (avance >= 40) { estado='Medio'; color='#d97706'; }
      else { estado='Lejos'; color='#b91c1c'; }
    }
    function kpi(label, value, color2){ return '<div class="kpi"><div class="k-label">'+label+'</div><div class="k-value text-[14px]" style="color:'+(color2||'')+'">'+value+'</div></div>'; }
    panel.innerHTML = '<div class="card">' +
      '<div class="flex items-center justify-between mb-2 pb-2 border-b border-slate-200">' +
        '<div class="text-[12px] font-extrabold text-slate-800 uppercase tracking-wide"><i class="fa-solid fa-chart-pie" style="color:#16a34a"></i> Tablero del mes · ' + mesKey + '</div>' +
      '</div>' +
      '<div class="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3">' +
        kpi('Ventas entregadas (sin IVA)', money2(vc.ventas)) +
        kpi('Costo variable de lo vendido', money2(vc.costo)) +
        kpi('Margen de contribución', money2(margen) + '<br/><span style="font-size:10px;color:#64748b;">' + (vc.ventas>0 ? (margen/vc.ventas*100).toFixed(1)+' %' : '-') + '</span>', '#15803d') +
        kpi('Gastos fijos del mes', money2(gf)) +
      '</div>' +
      '<div class="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3">' +
        kpi('Resultado operativo / EBITDA simple', money2(resOp) + '<br/><span style="font-size:10px;color:#64748b;">' + (vc.ventas>0 ? (resOp/vc.ventas*100).toFixed(1)+' %' : '-') + '</span>', resOp>=0?'#15803d':'#b91c1c') +
        kpi('Flujo de caja del mes', money2(fc.neto) + '<br/><span style="font-size:10px;color:#64748b;">Ing '+money2(fc.ing)+' · Egr '+money2(fc.egr)+'</span>', fc.neto>=0?'#15803d':'#b91c1c') +
        kpi('Cuentas por cobrar / pagar', money2(cxc) + '<br/><span style="font-size:10px;color:#64748b;">Pagar: '+money2(cxp)+'</span>') +
        kpi('PE mensual / Avance', (peKg>0 ? peKg.toFixed(1)+' kg' : '-') + '<br/><span style="font-size:10px;color:'+color+';font-weight:700;">' + (avance>0 ? avance.toFixed(1)+' % · '+estado : '-') + '</span>') +
      '</div>' +
      '<div class="grid grid-cols-2 md:grid-cols-4 gap-2 mb-2">' +
        kpi('Kg entregados del mes', vc.kg.toFixed(1) + ' kg') +
        kpi('Stock aprox. (producido - entregado)', stock.toFixed(1) + ' kg') +
        kpi('Facturado del mes', money2(fact)) +
        kpi('eCheqs en cartera / depósito', money2(ech) + '<br/><span style="font-size:10px;color:#64748b;">Saldo bancos: '+money2(saldo)+'</span>') +
      '</div>' +
      '<div style="font-size:10px;color:#64748b;margin-top:6px;">El PE y el avance se calculan sobre <b>ventas entregadas</b> del mes (remitos + entregas internas), no sobre lo producido. Si no cargaste todos los pagos en Bancos, el flujo de caja refleja solo lo registrado.</div>' +
    '</div>';
  };

  // ===== ENTREGAS INTERNAS =====
  function getEntregasPorItem(p, idx){
    var sum=0;
    (p.remitos||[]).forEach(function(r){ getRemitoLineas(p,r).forEach(function(L){ if (L.itemIdx===idx) sum += N2(L.cantidad); }); });
    (p.entregasInternas||[]).forEach(function(e){ getEntregaInternaLineas(p,e).forEach(function(L){ if (L.itemIdx===idx) sum += N2(L.cantidad); }); });
    return sum;
  }

  function addEntregaInternaSection(presId){
    var p = (getState() && getState().presupuestos || []).find(function(x){ return x.id === presId; });
    if (!p) return;
    var modal = document.querySelector('#modalComprobantesBg .modal');
    if (!modal) return;
    var old = document.getElementById('compEntregasInternasSection'); if (old) old.remove();
    p.entregasInternas = p.entregasInternas || [];
    var listHtml = p.entregasInternas.length ? p.entregasInternas.map(function(e){
      var lines = getEntregaInternaLineas(p,e);
      var det = lines.map(function(L){ return 'Ø'+L.item.diametro+'×'+L.item.longitud+': '+N2(L.cantidad)+' u.'; }).join(' · ');
      return '<tr><td>'+esc2(e.fecha)+'</td><td>'+esc2(det)+'</td><td class="num"><b>'+N2(e.cantidad).toLocaleString('es-AR')+' u.</b></td><td><button class="btn btn-danger btn-sm" onclick="window._eliminarEntregaInterna(\''+p.id+'\',\''+e.id+'\')"><i class="fa-solid fa-trash"></i></button></td></tr>';
    }).join('') : '<tr><td colspan="4" class="empty">Sin entregas internas cargadas.</td></tr>';
    var formRows = (p.items||[]).map(function(it, idx){
      var presQ = N2(it.cantidad);
      var entregado = getEntregasPorItem(p, idx);
      var disp = Math.max(0, presQ - entregado);
      return '<tr><td>'+esc2('Ø'+it.diametro+'×'+it.longitud+' mm'+(it.colorPrinc?' '+it.colorPrinc:''))+'</td><td class="num">'+presQ.toLocaleString('es-AR')+'</td><td class="num">'+entregado.toLocaleString('es-AR')+'</td><td class="num">'+disp.toLocaleString('es-AR')+'</td><td><input id="compEntQty_'+idx+'" type="number" min="0" max="'+disp+'" value="0" style="width:90px;"/></td></tr>';
    }).join('');
    var div = document.createElement('div');
    div.id = 'compEntregasInternasSection';
    div.style.marginTop = '14px';
    div.innerHTML = '<div style="border-top:1px solid #e2e8f0;margin:14px 0 10px;"></div>' +
      '<div style="font-size:12px;font-weight:800;color:#334155;margin-bottom:4px;">ENTREGAS INTERNAS (ventas sin factura ni remito)</div>' +
      '<table class="paper-table" style="margin-bottom:6px;"><thead><tr><th>Fecha</th><th>Detalle</th><th class="num">Cant.</th><th></th></tr></thead><tbody>'+listHtml+'</tbody></table>' +
      '<div style="display:grid;grid-template-columns:1fr 1.4fr;gap:6px;margin-bottom:6px;"><div><label>Fecha entrega</label><input id="compEntFecha" type="date" value="'+today()+'"/></div></div>' +
      '<table class="paper-table" style="margin-bottom:8px;"><thead><tr><th>Tubo</th><th class="num">Presup.</th><th class="num">Entregado</th><th class="num">Disponible</th><th>Entregar ahora</th></tr></thead><tbody>'+formRows+'</tbody></table>' +
      '<button class="btn btn-primary btn-sm" onclick="window._guardarEntregaInterna(\''+p.id+'\')"><i class="fa-solid fa-box-open"></i> Registrar entrega interna</button>';
    modal.appendChild(div);
  }

  window._guardarEntregaInterna = function(presId){
    var p = (getState() && getState().presupuestos || []).find(function(x){ return x.id === presId; });
    if (!p) return;
    var fechaEl = document.getElementById('compEntFecha');
    var fecha = fechaEl ? (fechaEl.value || today()) : today();
    var lines = [];
    (p.items||[]).forEach(function(it, idx){
      var el = document.getElementById('compEntQty_'+idx);
      var q = el ? (parseInt(el.value,10)||0) : 0;
      if (q > 0) lines.push({ itemIdx: idx, itemId: it.itemId, codigo: it.codigo, cantidad: q });
    });
    if (!lines.length) return (typeof toast==='function'?toast('Ingresá cantidad entregada de al menos un tubo','err'):alert('Ingresá cantidad'));
    var total = lines.reduce(function(s,L){ return s + L.cantidad; }, 0);
    p.entregasInternas = p.entregasInternas || [];
    p.entregasInternas.push({ id: (typeof uid==='function'?uid('ent'):('ent'+Date.now())), fecha: fecha, items: lines, cantidad: total });
    if (typeof save === 'function') save(['presupuestos']);
    if (typeof window.abrirModalComprobantes === 'function') window.abrirModalComprobantes(presId);
    if (typeof renderFinComprobantes === 'function') renderFinComprobantes();
    if (typeof renderFinCobrar === 'function') renderFinCobrar();
    if (typeof renderFinanzas === 'function') renderFinanzas();
    if (typeof window.renderTablero === 'function') window.renderTablero();
    if (typeof toast==='function') toast('Entrega interna registrada','ok');
  };

  window._eliminarEntregaInterna = function(presId, id){
    var p = (getState() && getState().presupuestos || []).find(function(x){ return x.id === presId; });
    if (!p) return;
    if (!confirm('¿Eliminar esta entrega interna?')) return;
    p.entregasInternas = (p.entregasInternas||[]).filter(function(e){ return e.id !== id; });
    if (typeof save === 'function') save(['presupuestos']);
    if (typeof window.abrirModalComprobantes === 'function') window.abrirModalComprobantes(presId);
    if (typeof renderFinComprobantes === 'function') renderFinComprobantes();
    if (typeof renderFinCobrar === 'function') renderFinCobrar();
    if (typeof renderFinanzas === 'function') renderFinanzas();
    if (typeof window.renderTablero === 'function') window.renderTablero();
  };

  function wrapModal(){
    if (typeof window.abrirModalComprobantes === 'function' && !window.abrirModalComprobantes.__tableroWrapped) {
      var orig = window.abrirModalComprobantes;
      window.abrirModalComprobantes = function(presId){
        var res = orig.apply(this, arguments);
        setTimeout(function(){ addEntregaInternaSection(presId); }, 40);
        return res;
      };
      window.abrirModalComprobantes.__tableroWrapped = true;
    }
  }

  setInterval(function(){
    try { ensureTableroUI(); wrapModal(); } catch(_){}
    try { var panel=document.getElementById('finsub-tablero'); if (panel && panel.style.display !== 'none') renderTablero(); } catch(_){}
  }, 1500);
  setTimeout(function(){ try { ensureTableroUI(); wrapModal(); } catch(_){} }, 600);
})();
// ===== FIN MÓDULO TABLERO =====