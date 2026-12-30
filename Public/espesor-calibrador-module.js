// ===== CALIBRADOR AUTOMÁTICO DE ESPESORES =====
(function(){
  function _N(v){ return (typeof N === 'function') ? N(v) : (Number(v) || 0); }

  window.recalcularFactorEspesor = function(){
    var st = (typeof STATE !== 'undefined') ? STATE : null;
    if (!st) return;
    var pesajes = (st.pesajes || []).filter(function(p){ return _N(p.espesorReal) > 0; });
    if (!pesajes.length) return;

    var oldFactor = (st.config && st.config.factorEspesor) ? st.config.factorEspesor : 1;
    var ratios = [];

    pesajes.forEach(function(p){
      var capas = [];
      capas.push({ gramaje: _N(p.pg), cantidad: 1, tipo: 'Principal' });
      var rell = (p.rellenos && p.rellenos.length) ? p.rellenos : [{ cant: _N(p.rc), ancho: _N(p.ra), gramaje: _N(p.rg) }];
      rell.forEach(function(r, idx){
        if (_N(r.cant) > 0 && _N(r.gramaje) > 0) {
          capas.push({ gramaje: _N(r.gramaje), cantidad: _N(r.cant), tipo: 'Relleno', grupoIdx: idx + 1 });
        }
      });
      capas.push({ gramaje: _N(p.tg), cantidad: 1, tipo: 'Tapa' });
      var capasF = capas.filter(function(c){ return c.gramaje > 0 && c.cantidad > 0; });
      if (!capasF.length) return;

      // Calcular espesor teórico SIN factor
      if (st.config) st.config.factorEspesor = 1;
      var m = (typeof modeloFisico === 'function') ? modeloFisico({ diametroInterno: _N(p.diametro), longitud: _N(p.longitud), capas: capasF }) : null;
      if (st.config) st.config.factorEspesor = oldFactor;

      if (!m || !(m.espesor > 0)) return;
      var ratio = _N(p.espesorReal) / m.espesor;
      if (isFinite(ratio) && ratio > 0) ratios.push(ratio);
    });

    if (!ratios.length) return;

    ratios.sort(function(a, b){ return a - b; });
    var muestra = ratios;
    if (ratios.length >= 5) {
      var cut = Math.max(1, Math.floor(ratios.length * 0.10));
      muestra = ratios.slice(cut, ratios.length - cut);
    }
    var factor = muestra.reduce(function(s, x){ return s + x; }, 0) / muestra.length;
    factor = Math.min(2.0, Math.max(0.5, factor));

    st.config = st.config || {};
    st.config.factorEspesor = Math.round(factor * 1000) / 1000;
    if (typeof save === 'function') save(['config']);
    if (typeof toast === 'function') toast('Factor de espesor calibrado: ' + st.config.factorEspesor.toFixed(3), 'ok');
    if (typeof recalcular === 'function') recalcular();
  };

  var origRegistrar = window.registrarPesaje;
  if (typeof origRegistrar === 'function' && !origRegistrar.__espesorWrapped) {
    window.registrarPesaje = function(){
      var r = origRegistrar.apply(this, arguments);
      setTimeout(function(){ try { window.recalcularFactorEspesor(); } catch(_){} }, 80);
      return r;
    };
    window.registrarPesaje.__espesorWrapped = true;
  }

  var origEliminar = window.eliminarPesaje;
  if (typeof origEliminar === 'function' && !origEliminar.__espesorWrapped) {
    window.eliminarPesaje = function(){
      var r = origEliminar.apply(this, arguments);
      setTimeout(function(){ try { window.recalcularFactorEspesor(); } catch(_){} }, 80);
      return r;
    };
    window.eliminarPesaje.__espesorWrapped = true;
  }

  var origArrancar = window.arrancarApp;
  if (typeof origArrancar === 'function' && !origArrancar.__espesorWrapped) {
    window.arrancarApp = function(){
      var r = origArrancar.apply(this, arguments);
      setTimeout(function(){ try { window.recalcularFactorEspesor(); } catch(_){} }, 800);
      return r;
    };
    window.arrancarApp.__espesorWrapped = true;
  }

  console.log('✅ Calibrador de espesores cargado.');
})();
// ===== FIN CALIBRADOR DE ESPESORES =====
