// ===== MÓDULO DASHBOARD EMPLEADOS: AGRUPAR RECIBOS POR AÑO v2 =====
(function(){
  if (!window.__empDashAniosAbiertos) window.__empDashAniosAbiertos = {};

  function getState(){ return (typeof STATE !== 'undefined') ? STATE : (window.STATE || {}); }
  function $(id){ return document.getElementById(id); }
  function _N(v){ return (typeof N === 'function') ? N(v) : (Number(v) || 0); }
  function _money(v){ return (typeof money === 'function') ? money(v) : ('$' + (Number(v)||0).toLocaleString('es-AR')); }
  function _esc(s){ return (typeof esc === 'function') ? esc(s) : String(s == null ? '' : s); }
  function _formatoFecha(f){ return (typeof formatoFecha === 'function') ? formatoFecha(f) : (f || ''); }

  function getEmpleadoActual(){
    if (typeof empleadoActual === 'function') {
      var e = empleadoActual();
      if (e) return e;
    }
    var st = getState();
    var id = st && st.config ? st.config.empleadoSeleccionadoId : null;
    return ((st && st.empleados) || []).find(function(x){ return x.id === id; }) || null;
  }

  function getAnio(r){
    var f = String((r && r.fecha) || '');
    var m = f.match(/(19|20)\d{2}/);
    if (m) return m[0];
    var p = String((r && r.periodo) || '');
    m = p.match(/(19|20)\d{2}/);
    if (m) return m[0];
    return 'Sin año';
  }

  function fechaOrdenable(r){
    var f = String((r && r.fecha) || '');
    var m = f.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (m) return m[1] + m[2] + m[3];
    m = f.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) return m[3] + String(m[2]).padStart(2,'0') + String(m[1]).padStart(2,'0');
    return '00000000';
  }

  function ordenarRecibos(list){
    return list.slice().sort(function(a, b){
      var fa = fechaOrdenable(a), fb = fechaOrdenable(b);
      if (fb !== fa) return fb.localeCompare(fa);
      return String((b && b.periodo) || '').localeCompare(String((a && a.periodo) || ''));
    });
  }

  window._toggleEmpDashAnio = function(anio){
    window.__empDashAniosAbiertos[anio] = !window.__empDashAniosAbiertos[anio];
    renderDashDetalleAgrupado();
  };

  window.renderDashDetalleAgrupado = function(){
    var cont = $('empDashDetalle');
    if (!cont) return;
    if (cont.__empDashBusy) return;
    cont.__empDashBusy = true;
    try {
      var emp = getEmpleadoActual();
      if (!emp) { return; }
      var st = getState();
      var recibos = ((st && st.recibos) || []).filter(function(r){ return r.empleadoId === emp.id; });
      if (!recibos.length) {
        cont.innerHTML = '<div class="empty">Sin recibos para el filtro seleccionado.</div>';
        return;
      }

      var selAnio = $('dashAnio');
      var selPer  = $('dashPeriodo');
      var yVal = selAnio ? selAnio.value : 'all';
      var pVal = selPer ? selPer.value : 'all';

      var filtrados = recibos.filter(function(r){
        var a = getAnio(r);
        var okY = (yVal === 'all' || String(a) === String(yVal));
        var okP = (pVal === 'all' || String(r.periodo) === String(pVal));
        return okY && okP;
      });

      if (!filtrados.length) {
        cont.innerHTML = '<div class="empty">Sin recibos para el filtro seleccionado.</div>';
        return;
      }

      var grupos = {};
      filtrados.forEach(function(r){
        var a = getAnio(r);
        if (!grupos[a]) grupos[a] = [];
        grupos[a].push(r);
      });

      var anios = Object.keys(grupos).sort(function(a, b){
        if (a === 'Sin año') return 1;
        if (b === 'Sin año') return -1;
        return Number(b) - Number(a);
      });

      var pagos = (st && st.pagosEmpleado) || [];
      var html = '';

      anios.forEach(function(anio, idx){
        var items = ordenarRecibos(grupos[anio]);
        var totalNeto = 0, totalPag = 0, totalPend = 0;
        items.forEach(function(r){
          var neto = _N(r.neto);
          var pag = pagos.filter(function(pg){ return pg.reciboId === r.id; }).reduce(function(s, pg){ return s + _N(pg.importe); }, 0);
          totalNeto += neto;
          totalPag += pag;
          totalPend += Math.max(0, neto - pag);
        });

        if (window.__empDashAniosAbiertos[anio] === undefined) {
          if (yVal !== 'all') window.__empDashAniosAbiertos[anio] = true;
          else window.__empDashAniosAbiertos[anio] = (idx === 0);
        }
        var abierto = !!window.__empDashAniosAbiertos[anio];

        html += '<div style="margin-bottom:8px;">' +
          '<div class="emp-dash-group-header" style="display:flex;justify-content:space-between;align-items:center;gap:8px;cursor:pointer;padding:7px 10px;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:8px;" onclick="window._toggleEmpDashAnio(\'' + anio + '\')">' +
            '<div style="font-size:12px;font-weight:800;color:#334155;">' +
              '<i class="fa-solid ' + (abierto ? 'fa-chevron-down' : 'fa-chevron-right') + '" style="width:12px;margin-right:6px;font-size:10px;"></i>' +
              anio + ' <span style="font-weight:600;color:#64748b;font-size:11px;">(' + items.length + ' recibo' + (items.length === 1 ? '' : 's') + ')</span>' +
            '</div>' +
            '<div style="font-size:10.5px;color:#64748b;text-align:right;">' +
              'Neto: <b>' + _money(totalNeto) + '</b> · Pagado: <b style="color:#15803d;">' + _money(totalPag) + '</b> · Pend: <b style="color:' + (totalPend > 0 ? '#b45309' : '#15803d') + ';">' + _money(totalPend) + '</b>' +
            '</div>' +
          '</div>' +
          '<div style="display:' + (abierto ? 'block' : 'none') + ';margin-top:6px;padding-left:4px;padding-right:4px;max-height:380px;overflow-y:auto;">';

        items.forEach(function(r){
          var pag = pagos.filter(function(pg){ return pg.reciboId === r.id; }).reduce(function(s, pg){ return s + _N(pg.importe); }, 0);
          var pend = Math.max(0, _N(r.neto) - pag);
          var estado = pend > 0 ? 'PENDIENTE' : (pag > _N(r.neto) ? 'PAGADO · SALDO A FAVOR' : 'PAGADO');
          var color = pend > 0 ? '#b45309' : '#15803d';

          html += '<div class="border border-slate-200 rounded-lg p-2 mb-2">' +
            '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">' +
              '<div><b>' + _esc(r.periodo) + '</b> · Fecha: ' + _formatoFecha(r.fecha) + '</div>' +
              '<div style="color:' + color + ';font-weight:700;font-size:11px">' + estado + '</div>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:6px;font-size:11px;align-items:center;">' +
              '<div>Neto: <b>' + _money(r.neto) + '</b></div>' +
              '<div>Pagado: <b>' + _money(pag) + '</b></div>' +
              '<div>Pendiente: <b>' + _money(pend) + '</b></div>' +
              '<div style="display:flex;gap:4px;justify-content:flex-end;">' +
                '<button class="btn btn-secondary btn-sm btn-edit-recibo" onclick="window.__editarRecibo(\'' + r.id + '\')" title="Editar recibo"><i class="fa-solid fa-pen"></i></button>' +
                '<button class="btn btn-danger btn-sm" onclick="eliminarRecibo(\'' + r.id + '\')">Eliminar</button>' +
              '</div>' +
            '</div>' +
          '</div>';
        });

        html += '</div></div>';
      });

      cont.innerHTML = html;
    } catch(err) {
      console.error('Error renderDashDetalleAgrupado:', err);
    } finally {
      cont.__empDashBusy = false;
    }
  };

  // Wrapper de renderDashEmpleado
  function wrapRenderDash(){
    if (typeof window.renderDashEmpleado === 'function' && !window.renderDashEmpleado.__empDashOrdenWrapped) {
      var orig = window.renderDashEmpleado;
      window.renderDashEmpleado = function(){
        var r = orig.apply(this, arguments);
        setTimeout(window.renderDashDetalleAgrupado, 50);
        return r;
      };
      window.renderDashEmpleado.__empDashOrdenWrapped = true;
    }
  }
  wrapRenderDash();

  // Observer sobre #empDashDetalle para agrupar si alguien lo redibuja plano
  function observeDetalle(){
    var cont = $('empDashDetalle');
    if (!cont || cont.__empDashObs) return;
    cont.__empDashObs = true;
    var mo = new MutationObserver(function(){
      if (cont.__empDashBusy) return;
      if (!cont.querySelector('.emp-dash-group-header')) {
        setTimeout(window.renderDashDetalleAgrupado, 30);
      }
    });
    mo.observe(cont, { childList: true });
  }

  document.addEventListener('change', function(e){
    if (e.target && (e.target.id === 'dashAnio' || e.target.id === 'dashPeriodo')) {
      setTimeout(window.renderDashDetalleAgrupado, 60);
    }
  });

  document.addEventListener('click', function(e){
    if (e.target && e.target.closest && e.target.closest('button[data-tab="empleados"]')) {
      setTimeout(function(){ wrapRenderDash(); observeDetalle(); window.renderDashDetalleAgrupado(); }, 150);
    }
  });

  setTimeout(function(){ wrapRenderDash(); observeDetalle(); window.renderDashDetalleAgrupado(); }, 600);
  setInterval(function(){
    try {
      wrapRenderDash(); observeDetalle();
      var cont = $('empDashDetalle');
      if (cont && !cont.querySelector('.emp-dash-group-header')) {
        window.renderDashDetalleAgrupado();
      }
    } catch(_){}
  }, 1500);
})();
// ===== FIN MÓDULO DASHBOARD EMPLEADOS AGRUPADO v2 =====
