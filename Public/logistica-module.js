// ===== MÓDULO LOGÍSTICA: empaque hexagonal vertical/horizontal =====
(function(){
  function $(id){ return document.getElementById(id); }
  function _N(v){ return (typeof N === 'function') ? N(v) : (Number(v) || 0); }
  function _money(v){ return (typeof money === 'function') ? money(v) : ('$' + (Number(v)||0).toLocaleString('es-AR')); }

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

    // Vertical: tubos parados. Base 1000x1200, capas hasta 2000 mm
    var baseV = maxHexInRect(1000, 1200, diamExtMm);
    var capasV = Math.floor(2000 / long);
    var totalV = capasV > 0 ? baseV * capasV : 0;

    // Horizontal: tubos acostados
    var totalH = 0;
    var orientacionH = '';
    if (long <= 1200) {
      var nAlong1200 = Math.floor(1200 / long);
      var crossA = maxHexInRect(1000, 2000, diamExtMm);
      var tA = nAlong1200 * crossA;
      if (tA > totalH) { totalH = tA; orientacionH = 'Horizontal (eje 1200)'; }
    }
    if (long <= 1000) {
      var nAlong1000 = Math.floor(1000 / long);
      var crossB = maxHexInRect(1200, 2000, diamExtMm);
      var tB = nAlong1000 * crossB;
      if (tB > totalH) { totalH = tB; orientacionH = 'Horizontal (eje 1000)'; }
    }

    var tubosPorPallet = Math.max(1, Math.max(totalV, totalH));
    var orientacion = (totalH > totalV) ? orientacionH : 'Vertical';

    var fleteInput = $('logFleteInput');
    var fletePorPallet = (fleteInput && fleteInput.value.trim() !== '')
      ? _N(fleteInput.value)
      : (STATE.config && STATE.config.fletePalletBsAs ? STATE.config.fletePalletBsAs : 150000);
    if (!(fletePorPallet > 0)) fletePorPallet = 150000;

    var pesoPalletKg = tubosPorPallet * pesoUnitKg;
    var fletePorKg = pesoPalletKg > 0 ? (fletePorPallet / pesoPalletKg) : 0;

    var tipoAuto = espesor < 2 ? 'liviano' : (espesor <= 5 ? 'semipesado' : 'pesado');
    var precioMercado = 0;
    if (tipoAuto === 'liviano') precioMercado = _N($('mktLiviano') ? $('mktLiviano').value : (STATE.config.precioMktLiviano || 2200));
    else if (tipoAuto === 'semipesado') precioMercado = _N($('mktSemi') ? $('mktSemi').value : (STATE.config.precioMktSemi || 1800));
    else precioMercado = _N($('mktPesado') ? $('mktPesado').value : (STATE.config.precioMktPesado || 1800));

    var costoPuestoCba = precioMercado + fletePorKg;
    var coefSugerido = Math.floor(costoPuestoCba * 0.95);
    var cantPallets = Math.ceil(cant / tubosPorPallet);

    if ($('logTubosPallet')) {
      $('logTubosPallet').textContent = tubosPorPallet.toLocaleString('es-AR');
      $('logTubosPallet').title = 'Orientación: ' + orientacion + ' · Peso pallet lleno: ' + pesoPalletKg.toFixed(1) + ' kg';
    }
    if ($('logPallets')) $('logPallets').textContent = cantPallets.toLocaleString('es-AR');
    if ($('logFleteTotal')) $('logFleteTotal').textContent = _money(cantPallets * fletePorPallet);
    if ($('logFleteKg')) $('logFleteKg').textContent = _money(fletePorKg);
    if ($('logCostoBase')) $('logCostoBase').textContent = _money(costoPuestoCba) + ' /kg';
    if ($('logCoefSugerido')) {
      $('logCoefSugerido').textContent = _money(coefSugerido) + ' /kg';
      window.__tubcorCoefSugerido = coefSugerido;
    }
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

  setTimeout(function(){ wrapRecalcular(); bindInputs(); actualizarLogistica(); }, 500);
  setInterval(function(){ try { wrapRecalcular(); bindInputs(); } catch(_){} }, 1500);
})();
// ===== FIN MÓDULO LOGÍSTICA HEXAGONAL =====
