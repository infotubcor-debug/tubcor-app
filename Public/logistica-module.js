// ===== MÓDULO LOGÍSTICA: empaque hexagonal vertical/horizontal + cartel =====
(function(){
  function $(id){ return document.getElementById(id); }
  function _N(v){ return (typeof N === 'function') ? N(v) : (Number(v) || 0); }
  function _money(v){ return (typeof money === 'function') ? money(v) : ('$' + (Number(v)||0).toLocaleString('es-AR')); }

  var BASE_W = 1000, BASE_L = 1200, ALTURA = 2000;

  function ocultarMercado(){
    try {
      var m = $('ingMercado');
      if (m) {
        var wrap = m.closest ? m.closest('div') : null;
        if (wrap) wrap.style.display = 'none';
      }
      var info = $('ingSegInfo');
      if (info) info.style.display = 'none';
      var label = $('rSegLabel');
      if (label && label.textContent && label.textContent.indexOf('/') !== -1) {
        label.textContent = label.textContent.split('/')[0].trim();
      }
    } catch(_){}
  }

  function countHexRows(W, H, D){
    if (!(D > 0) || W < D || H < D) return 0;
    var colsEven = Math.floor(W / D);
    var colsOdd = Math.floor((W - D / 2) / D);
    if (colsOdd < 0) colsOdd = 0;
    var dy = D * Math.sqrt(3) / 2;
    var nRows = Math.floor((H - D) / dy) + 1;
    if (nRows < 1) return 0;
    var evenRows = Math.ceil(nRows / 2);
    var oddRows = Math.floor(nRows / 2);
    return evenRows * colsEven + oddRows * colsOdd;
  }

  function maxHexInRect(W, H, D){
    return Math.max(countHexRows(W, H, D), countHexRows(H, W, D));
  }

  function lca(a, b){
    var set = new Set();
    var n = a;
    while (n) { set.add(n); n = n.parentElement; }
    n = b;
    while (n) { if (set.has(n)) return n; n = n.parentElement; }
    return null;
  }

  function ensureBanner(){
    var banner = $('logOrientacionExt');
    if (banner) return banner;
    var tubosEl = $('logTubosPallet');
    if (!tubosEl) return null;
    var refEl = $('logFleteTotal') || tubosEl;
    var anc = lca(tubosEl, refEl) || tubosEl.parentElement;
    if (!anc || !anc.parentElement) return null;

    banner = document.createElement('div');
    banner.id = 'logOrientacionExt';
    banner.style.cssText = 'margin:6px 0 8px 0;padding:6px 8px;border-radius:6px;font-size:11px;font-weight:700;text-align:center;border:1px solid #cbd5e1;background:#f8fafc;color:#334155;line-height:1.35;';
    anc.parentElement.insertBefore(banner, anc);

    var card = anc.closest ? anc.closest('.card') : null;
    if (card) {
      card.querySelectorAll('span, div, p, small').forEach(function(el){
        if (el.children.length === 0 && /verticales en cuadr[ií]cula/i.test(el.textContent || '')) {
          el.style.display = 'none';
        }
      });
    }
    return banner;
  }

  function actualizarLogistica(){
    if (typeof STATE === 'undefined' || !STATE || !STATE.resultados) return;
    var res = STATE.resultados;
    var diam = _N(res.diam);
    var long = _N(res.long);
    var espesor = _N(res.espesor);
    var pesoUnitKg = _N(res.pesoUnitKg);
    var cant = _N(res.cant) || 1;
    if (diam <= 0 || long <= 0 || espesor <= 0 || pesoUnitKg <= 0) return;

    var diamExtMm = diam + 2 * espesor;

    // Vertical (parados): base 1000x1200, altura 2000
    var baseV = maxHexInRect(BASE_W, BASE_L, diamExtMm);
    var capasV = Math.floor(ALTURA / long);
    var totalV = capasV > 0 ? baseV * capasV : 0;

    // Horizontal (acostados): sección ancho x 2000, a lo largo del eje 1200 o 1000
    var totalH = 0;
    var crossH = 0, nLargoH = 0, ejeH = 0, seccionAnchoH = 0;

    if (long <= BASE_L) {
      var nAlongL = Math.floor(BASE_L / long);
      var crossL = maxHexInRect(BASE_W, ALTURA, diamExtMm);
      var tL = nAlongL * crossL;
      if (tL > totalH) { totalH = tL; crossH = crossL; nLargoH = nAlongL; ejeH = BASE_L; seccionAnchoH = BASE_W; }
    }
    if (long <= BASE_W) {
      var nAlongW = Math.floor(BASE_W / long);
      var crossW = maxHexInRect(BASE_L, ALTURA, diamExtMm);
      var tW = nAlongW * crossW;
      if (tW > totalH) { totalH = tW; crossH = crossW; nLargoH = nAlongW; ejeH = BASE_W; seccionAnchoH = BASE_L; }
    }

    var esHorizontal = totalH > totalV;
    var tubosPorPallet = Math.max(1, Math.max(totalV, totalH));
    var pesoPalletKg = tubosPorPallet * pesoUnitKg;

    var fleteInput = $('logFleteInput');
    var fletePorPallet = (fleteInput && fleteInput.value.trim() !== '')
      ? _N(fleteInput.value)
      : (STATE.config && STATE.config.fletePalletBsAs ? STATE.config.fletePalletBsAs : 150000);
    if (!(fletePorPallet > 0)) fletePorPallet = 150000;

    var fletePorKg = pesoPalletKg > 0 ? (fletePorPallet / pesoPalletKg) : 0;

    var tipoAuto = espesor < 2 ? 'liviano' : (espesor <= 5 ? 'semipesado' : 'pesado');
    var precioMercado = 0;
    if (tipoAuto === 'liviano') precioMercado = _N($('mktLiviano') ? $('mktLiviano').value : (STATE.config.precioMktLiviano || 2200));
    else if (tipoAuto === 'semipesado') precioMercado = _N($('mktSemi') ? $('mktSemi').value : (STATE.config.precioMktSemi || 1800));
    else precioMercado = _N($('mktPesado') ? $('mktPesado').value : (STATE.config.precioMktPesado || 1800));

    var costoPuestoCba = precioMercado + fletePorKg;
    var coefSugerido = Math.floor(costoPuestoCba * 0.95);
    var cantPallets = Math.ceil(cant / tubosPorPallet);

    if ($('logTubosPallet')) $('logTubosPallet').textContent = tubosPorPallet.toLocaleString('es-AR');
    if ($('logPallets')) $('logPallets').textContent = cantPallets.toLocaleString('es-AR');
    if ($('logFleteTotal')) $('logFleteTotal').textContent = _money(cantPallets * fletePorPallet);
    if ($('logFleteKg')) $('logFleteKg').textContent = _money(fletePorKg);
    if ($('logCostoBase')) $('logCostoBase').textContent = _money(costoPuestoCba) + ' /kg';
    if ($('logCoefSugerido')) {
      $('logCoefSugerido').textContent = _money(coefSugerido) + ' /kg';
      window.__tubcorCoefSugerido = coefSugerido;
    }
    window.__tubcorCoefSugeridoLogistica = coefSugerido;

    var banner = ensureBanner();
    if (banner) {
      if (esHorizontal) {
        banner.style.background = '#eff6ff';
        banner.style.borderColor = '#bfdbfe';
        banner.style.color = '#1e40af';
        banner.innerHTML = 'Horizontal (acostados) · Sección ' + seccionAnchoH + '×' + ALTURA + ' · Eje ' + ejeH + ' mm' +
          '<br/><span style="font-weight:600;">A lo largo: ' + nLargoH + ' · Tubos/sección: ' + crossH.toLocaleString('es-AR') +
          ' · Peso pallet lleno: ' + pesoPalletKg.toFixed(1) + ' kg</span>';
      } else {
        banner.style.background = '#f0fdf4';
        banner.style.borderColor = '#bbf7d0';
        banner.style.color = '#166534';
        banner.innerHTML = 'Vertical (parados) · Base ' + BASE_W + '×' + BASE_L + ' · Altura máx. ' + ALTURA + ' mm' +
          '<br/><span style="font-weight:600;">Capas: ' + Math.max(0, capasV) + ' · Tubos/capa: ' + baseV.toLocaleString('es-AR') +
          ' · Peso pallet lleno: ' + pesoPalletKg.toFixed(1) + ' kg</span>';
      }
    }

    // Recalcular si el coeficiente sugerido cambió y no hay override manual
    var curCoef = (typeof res.coefAplicado === 'number') ? res.coefAplicado : 0;
    var manualActivo = (typeof window.__tubcorCoefManual === 'number' && window.__tubcorCoefManual > 0) ||
                       (typeof window.__tubcorPrecioUnitManual === 'number' && window.__tubcorPrecioUnitManual > 0) ||
                       window.__tubcorForzandoManual === true;
    var escribiendoCoef = document.activeElement && document.activeElement.id === 'ingCoefManual';
    if (!manualActivo && !escribiendoCoef && Math.abs(curCoef - coefSugerido) > 0.5) {
      if (!window.__logisticaRecalcPending) {
        window.__logisticaRecalcPending = true;
        try {
          if (typeof window.recalcular === 'function') window.recalcular();
        } finally {
          setTimeout(function(){ window.__logisticaRecalcPending = false; }, 60);
        }
      }
    }

    ocultarMercado();
  }

  function wrapRecalcular(){
    if (typeof window.recalcular === 'function' && !window.recalcular.__logisticaHexWrapped) {
      var orig = window.recalcular;
      window.recalcular = function(){
        var r = orig.apply(this, arguments);
        setTimeout(actualizarLogistica, 30);
        return r;
      };
      window.recalcular.__logisticaHexWrapped = true;
    }
  }

  function bindInputs(){
    ['logFleteInput','mktLiviano','mktSemi','mktPesado'].forEach(function(id){
      var el = $(id);
      if (el && !el.__logisticaHexBound) {
        el.addEventListener('input', function(){ setTimeout(actualizarLogistica, 10); });
        el.addEventListener('change', function(){ setTimeout(actualizarLogistica, 10); });
        el.__logisticaHexBound = true;
      }
    });
  }

  setTimeout(function(){ wrapRecalcular(); bindInputs(); actualizarLogistica(); ocultarMercado(); }, 400);
  setInterval(function(){ try { wrapRecalcular(); bindInputs(); ocultarMercado(); } catch(_){} }, 1500);
})();
// ===== FIN MÓDULO LOGÍSTICA HEXAGONAL =====
