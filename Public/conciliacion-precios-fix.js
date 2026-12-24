// ===== FIX CONCILIACIÓN (signo del ajuste) Y PRECIOS (usar mes elegido) =====
(function(){
  function $id(id){ return document.getElementById(id); }
  function _N(v){ return (typeof N === 'function') ? N(v) : (Number(v) || 0); }
  function _money(v){ return (typeof money === 'function') ? money(v) : ('$' + (Number(v)||0).toLocaleString('es-AR')); }
  function _toast(msg, tipo){ if (typeof toast === 'function') toast(msg, tipo || 'ok'); }
  function _today(){ return (typeof today === 'function') ? today() : new Date().toISOString().slice(0,10); }
  function _getState(){ return (typeof STATE !== 'undefined') ? STATE : (window.STATE || {}); }
  function _save(keys){
    try {
      if (typeof save === 'function') return save(keys);
      if (typeof saveState === 'function') return saveState(keys);
    } catch(e){ console.error('save error:', e); }
  }

  // ----- 1) CONCILIACIÓN: signo correcto del ajuste -----
  window.actualizarSaldoReal = function(id){
    const st = _getState();
    const b = (st.bancos || []).find(x => x.id === id);
    if (!b) return;
    const calc = (typeof saldoCuenta === 'function') ? saldoCuenta(b.id) : 0;
    const realStr = prompt(
      'Saldo real de "' + b.nombre + '" según home banking:\n\n' +
      'Saldo calculado: ' + _money(calc) + '\n\n' +
      'Ingresá el saldo real:',
      (b.saldoReal != null ? Number(b.saldoReal).toFixed(2) : Number(calc).toFixed(2))
    );
    if (realStr === null) return;
    const real = _N(realStr);

    b.saldoReal = real;
    b.ultimaConciliacion = _today();
    _save(['bancos']);

    const dif = real - calc;
    if (Math.abs(dif) > 0.01){
      const ok = confirm(
        'Hay una diferencia de ' + _money(dif) + '.\n\n' +
        (dif > 0
          ? 'El banco tiene MÁS plata que la calculada. ¿Registrar un INGRESO por la diferencia?'
          : 'El banco tiene MENOS plata que la calculada. ¿Registrar un EGRESO/AJUSTE por la diferencia?')
      );
      if (ok){
        st.movBancos = st.movBancos || [];
        if (dif > 0){
          st.movBancos.push({
            id: uid('mb'), cuentaId: b.id, fecha: _today(),
            tipo: 'ingreso', importe: Math.abs(dif),
            concepto: 'Ajuste de conciliación bancaria (faltaba ingreso)',
            conciliado: true
          });
        } else {
          st.movBancos.push({
            id: uid('mb'), cuentaId: b.id, fecha: _today(),
            tipo: 'ajuste', importe: Math.abs(dif),
            concepto: 'Ajuste de conciliación bancaria (egreso no registrado)',
            conciliado: true
          });
        }
        _save(['movBancos']);
        b.saldoReal = saldoCuenta(b.id);
        _save(['bancos']);
      }
    }
    if (typeof renderFinConciliacion === 'function') renderFinConciliacion();
    if (typeof renderFinBancos === 'function') renderFinBancos();
    if (typeof renderFinanzas === 'function') renderFinanzas();
    _toast('Conciliación actualizada', 'ok');
  };

  // ----- 2) PRECIOS: guardar en el mes elegido del selector -----
  window.tubcorGuardarPrecios = async function(){
    const st = _getState();
    if (!st || !st.config) return;

    if (typeof leerPreciosUI !== 'function'){
      console.error('leerPreciosUI no está disponible');
      return;
    }
    const datos = leerPreciosUI();

    const todosCero = _N(datos.precioCP) === 0 && _N(datos.precioCR) === 0 && _N(datos.precioCT) === 0;
    if (todosCero && !window.__tubcorForzarGuardadoPrecios){
      console.log('[TUBCOR] Precios en 0, no se guarda.');
      return;
    }

    // Tomamos el mes desde el selector si existe y tiene valor; sino mes actual
    let mes = '';
    const sel = $id('preciosMesExt');
    if (sel && sel.value) mes = sel.value;
    if (!mes){
      mes = (typeof mesActualKey === 'function')
        ? mesActualKey()
        : new Date().toISOString().slice(0,7);
    }

    st.config.preciosHistorial = st.config.preciosHistorial || {};
    datos.guardado = new Date().toISOString();
    st.config.preciosHistorial[mes] = datos;
    st.config.preciosActuales = datos;

    try {
      if (typeof save === 'function') await save(['config']);
      else if (typeof saveState === 'function') await saveState(['config']);
    } catch(e){ console.error(e); }

    if (typeof renderHistPrecios === 'function') renderHistPrecios();
    if (typeof renderEstadoPrecios === 'function') renderEstadoPrecios();
    if (typeof renderKPIsPrecios === 'function') renderKPIsPrecios();

    const est = $id('preciosEstadoExt');
    if (est){
      est.textContent = 'Precios de ' + mes + ' guardados';
      est.style.color = '#15803d';
    }

    if (window.__tubcorForzarGuardadoPrecios){
      if (typeof toastMsg === 'function') toastMsg('Precios de ' + mes + ' guardados', 'ok');
      else _toast('Precios de ' + mes + ' guardados', 'ok');
      window.__tubcorForzarGuardadoPrecios = false;
    } else {
      _toast('Precios de ' + mes + ' guardados', 'ok');
    }
  };

  console.log('✅ Fix conciliación y precios cargado.');
})();
// ===== FIN FIX CONCILIACIÓN / PRECIOS =====