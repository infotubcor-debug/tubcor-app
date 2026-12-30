// ===== CALIBRADOR AUTOMÁTICO DE ESPESORES (v2 silencioso y basado en Catálogo) =====
(function(){
  function _N(v){ return (typeof N === 'function') ? N(v) : (Number(v) || 0); }

  window.recalcularFactorEspesor = function(opts){
    opts = opts || {};
    var st = (typeof STATE !== 'undefined') ? STATE : null;
    if (!st) return;
    var oldFactor = (st.config && st.config.factorEspesor) ? _N(st.config.factorEspesor) : 1;
    if (!(oldFactor > 0)) oldFactor = 1;

    // Solo usar espesorReal cargado en Catálogo (flujo real del usuario)
    var catalogo = st.catalogo || [];
    var ratios = [];

    catalogo.forEach(function(c){
      var espReal = _N(c.espesorReal);
      if (!(espReal > 0)) return;
      var capas = [{ gramaje: _N(c.gramajePrinc), cantidad: 1, tipo: 'Principal' }];
      (c.rellenos || []).forEach(function(r, idx){
        if (_N(r.cant) > 0 && _N(r.gramaje) > 0) {
          capas.push({ gramaje: _N(r.gramaje), cantidad: _N(r.cant), tipo: 'Relleno', grupoIdx: idx + 1 });
        }
      });
      capas.push({ gramaje: _N(c.gramajeTapa), cantidad: 1, tipo: 'Tapa' });
      var capasF = capas.filter(function(x){ return x.gramaje > 0 && x.cantidad > 0; });
      if (!capasF.length) return;

      if (st.config) st.config.factorEspesor = 1;
      var m = (typeof modeloFisico === 'function')
        ? modeloFisico({ diametroInterno: _N(c.diametro), longitud: _N(c.longitud), capas: capasF })
        : null;
      if (st.config) st.config.factorEspesor = oldFactor;

      if (!m || !(m.espesor > 0)) return;
      var ratio = espReal / m.espesor;
      if (isFinite(ratio) && ratio > 0.3 && ratio < 3) ratios.push(ratio);
    });

    var newFactor = 1;
    if (ratios.length) {
      ratios.sort(function(a,b){ return a-b; });
      var muestra = ratios;
      if (ratios.length >= 5) {
        var cut = Math.max(1, Math.floor(ratios.length * 0.10));
        muestra = ratios.slice(cut, ratios.length - cut);
      }
      newFactor = muestra.reduce(function(s,x){ return s + x; }, 0) / muestra.length;
      newFactor = Math.min(2.0, Math.max(0.5, newFactor));
    }

    st.config = st.config || {};
    var changed = Math.abs((st.config.factorEspesor || 1) - newFactor) > 0.0005;
    st.config.factorEspesor = Math.round(newFactor * 1000) / 1000;

    if (changed) {
      if (typeof save === 'function') save(['config']);
      if (!opts.silent && typeof toast === 'function') {
        toast('Factor de espesor calibrado: ' + st.config.factorEspesor.toFixed(3), 'ok');
      }
    }
    if (typeof recalcular === 'function' && !opts.noRecalc) {
      try { recalcular(); } catch(_){}
    }
  };

  // Registrar / eliminar pesajes: recalcular en silencio (no usan espesorReal para el factor)
  function wrapSilencioso(nombreFn){
    var orig = window[nombreFn];
    if (typeof orig === 'function' && !orig.__espesorWrapped2) {
      window[nombreFn] = function(){
        var r = orig.apply(this, arguments);
        setTimeout(function(){ try { window.recalcularFactorEspesor({ silent: true, noRecalc: true }); } catch(_){} }, 80);
        return r;
      };
      window[nombreFn].__espesorWrapped2 = true;
    }
  }
  wrapSilencioso('registrarPesaje');
  wrapSilencioso('eliminarPesaje');

  // Al arrancar la App: recalcular en silencio para no tapar "Bienvenido"
  var origArrancar = window.arrancarApp;
  if (typeof origArrancar === 'function' && !origArrancar.__espesorWrapped2) {
    window.arrancarApp = function(){
      var r = origArrancar.apply(this, arguments);
      setTimeout(function(){
        try { window.recalcularFactorEspesor({ silent: true, noRecalc: true }); } catch(_){}
      }, 800);
      return r;
    };
    window.arrancarApp.__espesorWrapped2 = true;
  }

  // Primera pasada al cargar el script (silenciosa)
  setTimeout(function(){
    try { window.recalcularFactorEspesor({ silent: true, noRecalc: true }); } catch(_){}
  }, 700);

  console.log('✅ Calibrador de espesores v2 cargado (silencioso).');
})();
// ===== FIN CALIBRADOR DE ESPESORES =====
