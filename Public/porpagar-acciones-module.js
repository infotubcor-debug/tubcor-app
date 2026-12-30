// ===== MÓDULO POR PAGAR: ACCIONES v2 (corregido uso de STATE) =====
(function(){
  if (!document.getElementById('ppActionsCSS')) {
    var ppCss = document.createElement('style');
    ppCss.id = 'ppActionsCSS';
    ppCss.textContent = '.pp-actions-cell{text-align:center;} .pp-actions{display:flex;gap:4px;justify-content:center;align-items:center;flex-wrap:wrap;} .pp-actions .btn{padding:3px 6px !important;font-size:10px !important;line-height:1.2;}';
    document.head.appendChild(ppCss);
  }

  function $(id){ return document.getElementById(id); }
  function getState(){ return (typeof STATE !== 'undefined') ? STATE : (window.STATE || {}); }
  function _N(v){ return (typeof N === 'function') ? N(v) : (Number(v) || 0); }
  function _esc(s){ return (typeof esc === 'function') ? esc(s) : String(s == null ? '' : s); }
  function _money(v){ return (typeof money === 'function') ? money(v) : ('$' + (Number(v)||0).toLocaleString('es-AR')); }
  function _toast(msg, tipo){ if (typeof toast === 'function') toast(msg, tipo || 'ok'); }
  function _today(){ return (typeof today === 'function') ? today() : new Date().toISOString().slice(0,10); }
  function _save(keys){ if (typeof save === 'function') save(keys); }
  function _formatoFecha(f){ return (typeof formatoFecha === 'function') ? formatoFecha(f) : (f || ''); }

  function ajustarAnchoAccion(){
    var th = document.querySelector('#finsub-pagar thead tr th:last-child');
    if (th) th.style.width = '340px';
  }

  window.renderFinPagar = function(){
    ajustarAnchoAccion();
    var st = getState();
    var hoy = new Date();
    var total = 0, vencido = 0, pagMes = 0;
    var mes = _today().slice(0,7);
    var obs = (st && Array.isArray(st.obligaciones)) ? st.obligaciones : [];
    var movs = (st && Array.isArray(st.movBancos)) ? st.movBancos : [];

    obs.forEach(function(o){
      if (o.cerrada) return;
      var pend = _N(o.importe) - (_N(o.pagado) || 0);
      if (pend > 0){
        total += pend;
        if (o.vencimiento && new Date(o.vencimiento) < hoy) vencido += pend;
      }
    });

    movs.forEach(function(m){
      if (m.tipo === 'egreso' && m.obligacionId && (m.fecha || '').slice(0,7) === mes) {
        pagMes += _N(m.importe);
      }
    });

    if ($('pgTotal')) $('pgTotal').textContent = _money(total);
    if ($('pgVencido')) $('pgVencido').textContent = _money(vencido);
    if ($('pgPagMes')) $('pgPagMes').textContent = _money(pagMes);

    var tb = $('pgLista');
    if (!tb) return;
    var list = obs.slice().sort(function(a,b){
      return (a.vencimiento || '9999').localeCompare(b.vencimiento || '9999');
    });

    tb.innerHTML = list.length ? list.map(function(o){
      var cerrada = !!o.cerrada;
      var pagado = _N(o.pagado) || 0;
      var pend = cerrada ? 0 : Math.max(0, _N(o.importe) - pagado);
      var vencidoBadge = (!cerrada && pend > 0 && o.vencimiento && new Date(o.vencimiento) < hoy)
        ? ' <span class="badge badge-red">vencido</span>' : '';
      var estadoBadge = cerrada
        ? ' <span class="badge badge-green">cerrada</span>'
        : (pend <= 0 && pagado > 0 ? ' <span class="badge badge-green">pagada</span>' : '');

      var botones = '';
      if (!cerrada && pend > 0) {
        botones += '<button class="btn btn-primary btn-sm" onclick="pagarObligacion(\'' + o.id + '\')" title="Registrar pago"><i class="fa-solid fa-hand-holding-dollar"></i> Pagar</button>';
      }
      botones += '<button class="btn btn-secondary btn-sm" onclick="window.__verPagosObligacion(\'' + o.id + '\')" title="Ver pagos"><i class="fa-solid fa-list-ul"></i> Pagos</button>';
      botones += '<button class="btn btn-secondary btn-sm" onclick="window.__editarObligacion(\'' + o.id + '\')" title="Editar / comprobante"><i class="fa-solid fa-file-invoice"></i> Comp.</button>';
      if (!cerrada && pend > 0) {
        botones += '<button class="btn btn-danger btn-sm" onclick="window.__cerrarObligacion(\'' + o.id + '\')" title="Cerrar con diferencia"><i class="fa-solid fa-check-double"></i> Cerrar</button>';
      }
      botones += '<button class="btn btn-danger btn-sm" onclick="eliminarObligacion(\'' + o.id + '\')" title="Eliminar"><i class="fa-solid fa-trash"></i></button>';

      return '<tr>' +
        '<td>' + _esc(o.proveedor) + '</td>' +
        '<td>' + _esc(o.concepto) + '</td>' +
        '<td>' + (o.vencimiento ? _formatoFecha(o.vencimiento) : '—') + vencidoBadge + '</td>' +
        '<td class="num">' + _money(o.importe) + '</td>' +
        '<td class="num">' + _money(pagado) + '</td>' +
        '<td class="num" style="font-weight:700;color:' + (pend > 0 ? '#b45309' : '#15803d') + '">' + _money(pend) + estadoBadge + '</td>' +
        '<td class="pp-actions-cell"><div class="pp-actions">' + botones + '</div></td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="7" class="empty">Sin obligaciones cargadas.</td></tr>';
  };

  window.__verPagosObligacion = function(id){
    var st = getState();
    var o = ((st.obligaciones || []).find(function(x){ return x.id === id; }));
    if (!o) return;
    var movs = (st.movBancos || []).filter(function(m){ return m.obligacionId === id && m.tipo === 'egreso'; });

    var div = document.createElement('div');
    div.className = 'modal-bg';
    div.style.zIndex = '9998';
    div.innerHTML = '<div class="modal" style="width: 720px; max-width: 96vw; max-height: 90vh; overflow:auto;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
        '<div><div style="font-size:15px;font-weight:800;">Pagos de la obligación</div>' +
        '<div style="font-size:11px;color:#64748b;">' + _esc(o.proveedor) + ' · ' + _esc(o.concepto) + '</div></div>' +
        '<button class="btn btn-secondary btn-sm" onclick="this.closest(\'.modal-bg\').remove()">Cerrar</button>' +
      '</div>' +
      '<table class="paper-table"><thead><tr><th>Fecha</th><th>Cuenta</th><th class="num">Importe</th><th>Concepto</th><th></th></tr></thead><tbody>' +
      (movs.length ? movs.map(function(m){
        var cta = (st.bancos || []).find(function(b){ return b.id === m.cuentaId; });
        return '<tr>' +
          '<td>' + _formatoFecha(m.fecha) + '</td>' +
          '<td>' + _esc(cta ? cta.nombre : '—') + '</td>' +
          '<td class="num">' + _money(m.importe) + '</td>' +
          '<td>' + _esc(m.concepto || '') + '</td>' +
          '<td><button class="btn btn-danger btn-sm" onclick="window.__eliminarPagoObligacion(\'' + m.id + '\',\'' + o.id + '\')"><i class="fa-solid fa-trash"></i></button></td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="5" class="empty">Sin pagos registrados.</td></tr>') +
      '</tbody></table>' +
      '<div style="margin-top:8px;font-size:12px;">Total pagado: <b>' + _money(o.pagado || 0) + '</b> · Pendiente: <b>' + _money(Math.max(0, _N(o.importe) - (_N(o.pagado) || 0))) + '</b></div>' +
    '</div>';
    document.body.appendChild(div);
  };

  window.__eliminarPagoObligacion = function(movId, obligId){
    if (!confirm('¿Eliminar este pago? Se descontará del total pagado de la obligación.')) return;
    var st = getState();
    var m = (st.movBancos || []).find(function(x){ return x.id === movId; });
    var o = (st.obligaciones || []).find(function(x){ return x.id === obligId; });
    if (!m || !o) return;

    o.pagado = Math.max(0, (_N(o.pagado) || 0) - _N(m.importe));
    st.movBancos = (st.movBancos || []).filter(function(x){ return x.id !== movId; });
    _save(['obligaciones','movBancos']);

    document.querySelectorAll('.modal-bg').forEach(function(mod){
      if (mod.innerHTML.indexOf('Pagos de la obligación') !== -1) mod.remove();
    });

    if (typeof renderFinPagar === 'function') renderFinPagar();
    if (typeof renderFinBancos === 'function') renderFinBancos();
    if (typeof renderFinanzas === 'function') renderFinanzas();
    window.__verPagosObligacion(obligId);
    _toast('Pago eliminado', 'ok');
  };

  window.__editarObligacion = function(id){
    var st = getState();
    var o = (st.obligaciones || []).find(function(x){ return x.id === id; });
    if (!o) return;

    var div = document.createElement('div');
    div.className = 'modal-bg';
    div.style.zIndex = '9998';
    div.innerHTML = '<div class="modal" style="width: 520px; max-width: 96vw;">' +
      '<div style="font-size:15px;font-weight:800;margin-bottom:10px;">Editar obligación / comprobante</div>' +
      '<div class="grid grid-cols-1 gap-2">' +
        '<div><label>Proveedor *</label><input id="pgEditProveedor" value="' + _esc(o.proveedor) + '"/></div>' +
        '<div><label>Concepto *</label><input id="pgEditConcepto" value="' + _esc(o.concepto) + '"/></div>' +
        '<div class="grid grid-cols-2 gap-2">' +
          '<div><label>Importe *</label><input id="pgEditImporte" type="number" step="0.01" value="' + _N(o.importe) + '"/></div>' +
          '<div><label>Vencimiento</label><input id="pgEditVenc" type="date" value="' + (o.vencimiento || '') + '"/></div>' +
        '</div>' +
        '<div><label>N° comprobante (opcional)</label><input id="pgEditComprobante" value="' + _esc(o.comprobante || '') + '"/></div>' +
      '</div>' +
      '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;">' +
        '<button class="btn btn-secondary btn-sm" onclick="this.closest(\'.modal-bg\').remove()">Cancelar</button>' +
        '<button class="btn btn-primary btn-sm" onclick="window.__guardarEdicionObligacion(\'' + o.id + '\', this)">Guardar</button>' +
      '</div>' +
    '</div>';
    document.body.appendChild(div);
  };

  window.__guardarEdicionObligacion = function(id, btn){
    var st = getState();
    var o = (st.obligaciones || []).find(function(x){ return x.id === id; });
    if (!o) return;
    var prov = $('pgEditProveedor').value.trim();
    var concepto = $('pgEditConcepto').value.trim();
    var importe = _N($('pgEditImporte').value);
    var venc = $('pgEditVenc').value || '';
    var comp = $('pgEditComprobante').value.trim();
    if (!prov || !concepto || !(importe > 0)) return _toast('Completá proveedor, concepto e importe', 'err');
    o.proveedor = prov;
    o.concepto = concepto;
    o.importe = importe;
    o.vencimiento = venc;
    o.comprobante = comp;
    _save(['obligaciones']);
    var modal = btn.closest('.modal-bg');
    if (modal) modal.remove();
    if (typeof renderFinPagar === 'function') renderFinPagar();
    if (typeof renderFinanzas === 'function') renderFinanzas();
    _toast('Obligación actualizada', 'ok');
  };

  window.__cerrarObligacion = function(id){
    var st = getState();
    var o = (st.obligaciones || []).find(function(x){ return x.id === id; });
    if (!o) return;
    var pend = Math.max(0, _N(o.importe) - (_N(o.pagado) || 0));
    if (pend <= 0.01) return _toast('Esta obligación ya está pagada', 'err');
    var msg = '¿Cerrar esta obligación con una diferencia de ' + _money(pend) + '?\n\nEl saldo restante se anulará y no sumará en Cuentas por Pagar.';
    if (!confirm(msg)) return;
    o.cerrada = true;
    o.saldoAnulado = pend;
    o.fechaCierre = _today();
    _save(['obligaciones']);
    if (typeof renderFinPagar === 'function') renderFinPagar();
    if (typeof renderFinanzas === 'function') renderFinanzas();
    _toast('Obligación cerrada con diferencia', 'ok');
  };

  setTimeout(function(){
    ajustarAnchoAccion();
    if (typeof renderFinPagar === 'function') renderFinPagar();
  }, 500);

  setInterval(function(){ try { ajustarAnchoAccion(); } catch(_){} }, 5000);
})();
// ===== FIN MÓDULO POR PAGAR ACCIONES v2 =====