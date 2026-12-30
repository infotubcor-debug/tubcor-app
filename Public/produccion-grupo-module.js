// ===== MÓDULO PRODUCCIÓN AGRUPADA v2 =====
(function(){
  function getState(){ return (typeof STATE !== 'undefined') ? STATE : (window.STATE || {}); }
  function $(id){ return document.getElementById(id); }
  function _N(v){ return (typeof N === 'function') ? N(v) : (Number(v) || 0); }
  function _esc(s){ return (typeof esc === 'function') ? esc(s) : String(s == null ? '' : s); }
  function _formatoFecha(f){ return (typeof formatoFecha === 'function') ? formatoFecha(f) : (f || ''); }

  window.renderHistorialAgrupado = function(){
    var tbody = $('prHist');
    if (!tbody) return;
    var st = getState();
    var list = (st && Array.isArray(st.produccion)) ? st.produccion : [];
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty">Sin registros.</td></tr>';
      return;
    }

    var groupsMap = {};
    list.forEach(function(p){
      var key = p.ofId || (String(p.ofNumero || '') + '|' + String(p.cliente || ''));
      if (!groupsMap[key]) {
        groupsMap[key] = {
          key: key, ofId: p.ofId || '', ofNumero: p.ofNumero || '', cliente: p.cliente || '',
          registros: [], cantidad: 0, kgTotal: 0, pesoAcum: 0, itemsMap: {}, fechas: []
        };
      }
      var g = groupsMap[key];
      var cant = _N(p.cantidad);
      var peso = _N(p.pesoPromedio);
      g.registros.push(p);
      g.cantidad += cant;
      g.pesoAcum += cant * peso;
      g.kgTotal += (cant * peso) / 1000;
      if (p.fecha) g.fechas.push(p.fecha);
      (p.items || []).forEach(function(it){
        var cf = _N(it.cantFab != null ? it.cantFab : it.cantidad);
        if (cf <= 0) return;
        var ikey = String(it.diametro || '') + 'x' + String(it.longitud || '');
        if (!g.itemsMap[ikey]) g.itemsMap[ikey] = { diametro: it.diametro, longitud: it.longitud, cant: 0 };
        g.itemsMap[ikey].cant += cf;
      });
    });

    var groups = Object.keys(groupsMap).map(function(k){ return groupsMap[k]; });
    groups.forEach(function(g){
      g.fechas.sort();
      g.fechaMax = g.fechas.length ? g.fechas[g.fechas.length - 1] : '';
      g.fechaMin = g.fechas.length ? g.fechas[0] : '';
    });
    groups.sort(function(a, b){ return String(b.fechaMax).localeCompare(String(a.fechaMax)); });

    var html = groups.map(function(g, gi){
      var pesoProm = g.cantidad > 0 ? (g.pesoAcum / g.cantidad) : 0;
      var detItems = Object.keys(g.itemsMap).map(function(k){
        var it = g.itemsMap[k];
        return 'Ø' + it.diametro + '×' + it.longitud + ': ' + it.cant.toLocaleString('es-AR') + ' u.';
      }).join(' · ');
      var detHtml = detItems ? '<br/><span style="font-size:9px;color:#64748b;">' + _esc(detItems) + '</span>' : '';
      var fechaTxt = (g.fechas.length > 1 && g.fechaMin !== g.fechaMax)
        ? (_formatoFecha(g.fechaMin) + ' al ' + _formatoFecha(g.fechaMax))
        : _formatoFecha(g.fechaMax);
      var registrosTxt = g.registros.length > 1
        ? ' <span style="font-size:9px;color:#64748b;">(' + g.registros.length + ' reg.)</span>'
        : '';

      var subHtml = g.registros.slice().sort(function(a,b){
        return String(b.fecha).localeCompare(String(a.fecha));
      }).map(function(p){
        var cant = _N(p.cantidad);
        var peso = _N(p.pesoPromedio);
        var kg = (cant * peso) / 1000;
        return '<tr>' +
          '<td>' + _formatoFecha(p.fecha) + '</td>' +
          '<td>' + cant.toLocaleString('es-AR') + ' u.</td>' +
          '<td>' + peso.toFixed(1) + ' g</td>' +
          '<td>' + kg.toFixed(2) + ' kg</td>' +
          '<td><button class="btn btn-danger btn-sm" onclick="eliminarProduccion(\'' + p.id + '\')"><i class="fa-solid fa-trash"></i></button></td>' +
        '</tr>';
      }).join('');

      return '<tr>' +
        '<td>' + _esc(fechaTxt) + registrosTxt + '</td>' +
        '<td><b>' + _esc(g.ofNumero) + '</b> · ' + _esc(g.cliente) + detHtml + '</td>' +
        '<td class="num">' + g.cantidad.toLocaleString('es-AR') + '</td>' +
        '<td class="num">' + pesoProm.toFixed(1) + ' g</td>' +
        '<td class="num">' + g.kgTotal.toFixed(2) + ' kg</td>' +
        '<td><button class="btn btn-secondary btn-sm" onclick="window._toggleProdDesglose(\'prodDesg_' + gi + '\')" title="Ver detalle de registros"><i class="fa-solid fa-list-ul"></i></button></td>' +
      '</tr>' +
      '<tr id="prodDesg_' + gi + '" style="display:none; background:#f8fafc;">' +
        '<td colspan="6" style="padding:6px 10px;">' +
          '<div style="font-size:10px;color:#64748b;margin-bottom:4px;">Detalle de registros de esta OF:</div>' +
          '<table style="width:100%;"><thead><tr><th>Fecha</th><th>Cantidad</th><th>Peso u.</th><th>Kg</th><th></th></tr></thead><tbody>' + subHtml + '</tbody></table>' +
        '</td>' +
      '</tr>';
    }).join('');

    tbody.innerHTML = html;
  };

  window._toggleProdDesglose = function(id){
    var el = document.getElementById(id);
    if (!el) return;
    el.style.display = (el.style.display === 'none' || !el.style.display) ? 'table-row' : 'none';
  };

  function wrapRender(){
    if (typeof window.renderProduccion === 'function' && !window.renderProduccion.__grupoProdWrapped) {
      var orig = window.renderProduccion;
      window.renderProduccion = function(){
        var r = orig.apply(this, arguments);
        setTimeout(window.renderHistorialAgrupado, 30);
        return r;
      };
      window.renderProduccion.__grupoProdWrapped = true;
    }
  }
  wrapRender();

  function observar(){
    var tbody = document.getElementById('prHist');
    if (!tbody || tbody.__grupoObs) return;
    tbody.__grupoObs = true;
    var mo = new MutationObserver(function(){
      if (tbody.querySelector('button[onclick*="_toggleProdDesglose"]') === null) {
        setTimeout(window.renderHistorialAgrupado, 20);
      }
    });
    mo.observe(tbody, { childList: true });
  }

  document.addEventListener('click', function(e){
    var tab = e.target && e.target.closest ? e.target.closest('button[data-tab="produccion"]') : null;
    if (tab) setTimeout(function(){ wrapRender(); window.renderHistorialAgrupado(); observar(); }, 150);
  });

  setTimeout(function(){ wrapRender(); window.renderHistorialAgrupado(); observar(); }, 50);
  setInterval(function(){
    try { wrapRender(); observar();
      var tbody = $('prHist');
      if (tbody && tbody.querySelector('button[onclick*="_toggleProdDesglose"]') === null) {
        window.renderHistorialAgrupado();
      }
    } catch(_){}
  }, 5000);
})();
// ===== FIN MÓDULO PRODUCCIÓN AGRUPADA v2 =====