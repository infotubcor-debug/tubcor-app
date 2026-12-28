// ===== MÓDULO AGRUPAR LISTADOS DE FINANZAS POR MES v2 =====
(function(){
  function _esc(s){ return (typeof esc === 'function') ? esc(s) : String(s == null ? '' : s); }

  var MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

  var targets = [
    { key: 'bancos',       selector: '#finMovLista',                dateCol: 0 },
    { key: 'echeqs',       selector: '#ecLista',                    dateCol: 3 },
    { key: 'porpagar',     selector: '#pgLista',                    dateCol: 2 },
    { key: 'porcobrar',    selector: '#cobLista',                   dateCol: 2 },
    { key: 'comprobantes', selector: '#finComprobantesLista tbody', dateCol: 2 }
  ];

  if (!window.__agOpenState) window.__agOpenState = {};

  function parseMonthFromText(txt){
    txt = String(txt || '');
    var m = txt.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (m) return m[1] + '-' + m[2];
    m = txt.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) return m[3] + '-' + String(m[2]).padStart(2, '0');
    return 'Sin fecha';
  }

  function labelMonth(key){
    if (key === 'Sin fecha') return 'Sin fecha';
    var parts = key.split('-');
    var y = parts[0], m = parseInt(parts[1], 10);
    return (MESES[m-1] || ('Mes ' + m)) + ' ' + y;
  }

  function ungroupTbody(tbody){
    Array.from(tbody.children).forEach(function(tr){
      if (tr.dataset && tr.dataset.agHeader === '1') {
        tr.remove();
      } else {
        tr.style.display = '';
        if (tr.dataset) delete tr.dataset.agGroup;
      }
    });
  }

  function groupTbody(tbody, cfg){
    if (!tbody) return;
    if (tbody.__agBusy) return;
    tbody.__agBusy = true;
    if (tbody.__agObserver) tbody.__agObserver.disconnect();

    try {
      ungroupTbody(tbody);

      var allChildren = Array.from(tbody.children);
      var emptyRow = allChildren.find(function(tr){ return tr.cells && tr.cells.length === 1; });
      var dataRows = allChildren.filter(function(tr){ return tr !== emptyRow; });

      if (dataRows.length < 3) {
        return;
      }

      var groups = {};
      dataRows.forEach(function(tr){
        var cell = tr.cells[cfg.dateCol];
        var key = parseMonthFromText(cell ? cell.textContent : '');
        if (!groups[key]) groups[key] = [];
        groups[key].push(tr);
      });

      var keys = Object.keys(groups).sort(function(a, b){
        if (a === 'Sin fecha') return 1;
        if (b === 'Sin fecha') return -1;
        return b.localeCompare(a);
      });

      var openState = window.__agOpenState[cfg.key] = window.__agOpenState[cfg.key] || {};

      dataRows.forEach(function(tr){ tr.remove(); });
      if (emptyRow) emptyRow.remove();

      var colsCount = dataRows[0].cells.length;

      keys.forEach(function(key, idx){
        if (openState[key] === undefined) {
          openState[key] = (idx === 0);
        }
        var abierto = !!openState[key];

        var header = document.createElement('tr');
        header.dataset.agHeader = '1';
        header.dataset.agGroupKey = key;
        header.style.cursor = 'pointer';
        header.style.background = '#f1f5f9';
        header.style.borderTop = '1px solid #e2e8f0';
        header.style.borderBottom = '1px solid #e2e8f0';
        var td = document.createElement('td');
        td.colSpan = colsCount;
        td.style.padding = '6px 10px';
        td.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;">' +
          '<span style="font-size:11px;font-weight:800;color:#334155;">' +
            '<i class="fa-solid ' + (abierto ? 'fa-chevron-down' : 'fa-chevron-right') + '" style="width:14px;margin-right:4px;"></i>' +
            labelMonth(key) +
          '</span>' +
          '<span class="badge badge-gray" style="font-size:10px;">' + groups[key].length + '</span>' +
        '</div>';
        header.appendChild(td);
        header.onclick = (function(k){
          return function(){ window.__toggleAgGroup(cfg.key, k); };
        })(key);

        tbody.appendChild(header);

        groups[key].forEach(function(tr){
          tr.dataset.agGroup = key;
          tr.style.display = abierto ? '' : 'none';
          tbody.appendChild(tr);
        });
      });

      if (emptyRow) tbody.appendChild(emptyRow);
    } finally {
      if (tbody.__agObserver) tbody.__agObserver.observe(tbody, { childList: true });
      tbody.__agBusy = false;
    }
  }

  window.__toggleAgGroup = function(key, groupKey){
    var openState = window.__agOpenState[key] = window.__agOpenState[key] || {};
    openState[groupKey] = !openState[groupKey];
    var abierto = openState[groupKey];

    var tbody = document.querySelector('[data-ag-key="' + key + '"]');
    if (!tbody) return;

    Array.from(tbody.children).forEach(function(tr){
      if (tr.dataset && tr.dataset.agGroup === groupKey) {
        tr.style.display = abierto ? '' : 'none';
      }
      if (tr.dataset && tr.dataset.agHeader === '1' && tr.dataset.agGroupKey === groupKey) {
        var icon = tr.querySelector('i');
        if (icon) icon.className = 'fa-solid ' + (abierto ? 'fa-chevron-down' : 'fa-chevron-right');
      }
    });
  };

  function setupTarget(cfg){
    var tbody = document.querySelector(cfg.selector);
    if (!tbody) return;
    tbody.dataset.agKey = cfg.key;

    if (!tbody.__agObserved) {
      tbody.__agObserved = true;
      var mo = new MutationObserver(function(){
        if (tbody.__agBusy) return;
        setTimeout(function(){
          if (tbody.__agBusy) return;
          groupTbody(tbody, cfg);
        }, 20);
      });
      tbody.__agObserver = mo;
      mo.observe(tbody, { childList: true });
    }

    var hasHeader = tbody.querySelector('tr[data-ag-header="1"]');
    var childRows = Array.from(tbody.children).filter(function(tr){ return tr.cells && tr.cells.length > 1; });

    if (!hasHeader && childRows.length >= 3) {
      groupTbody(tbody, cfg);
    } else if (hasHeader) {
      // Ya está agrupado; no hacemos nada
    }
  }

  function setupAll(){
    targets.forEach(function(cfg){
      try { setupTarget(cfg); } catch(e){}
    });
  }

  setTimeout(setupAll, 600);
  setInterval(setupAll, 1200);

  document.addEventListener('click', function(e){
    if (e.target && e.target.closest && e.target.closest('button[data-tab="finanzas"], #finSubTabs button')) {
      setTimeout(setupAll, 150);
    }
  });
})();
// ===== FIN MÓDULO AGRUPAR LISTADOS =====
