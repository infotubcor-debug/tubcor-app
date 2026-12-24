// ===== MÓDULO EMPLEADOS: modo solo lectura + edicion recibos/pagos/horas extra =====
(function(){
  var empEditMode = true;
  var reciboEditId = null;
  var pagoEditId = null;
  var heEditId = null;

  function $(id){ return document.getElementById(id); }

  // CSS para que se note que esta en solo lectura
  if (!document.getElementById('empReadonlyCSS')) {
    var style = document.createElement('style');
    style.id = 'empReadonlyCSS';
    style.textContent = `
      .emp-readonly-box input:disabled, .emp-readonly-box textarea:disabled, .emp-readonly-box select:disabled {
        background-color: #f1f5f9 !important;
        color: #475569 !important;
        border-color: #cbd5e1 !important;
        cursor: not-allowed !important;
        opacity: 0.95;
      }
      .emp-readonly-badge {
        display: inline-block; font-size: 9px; font-weight: 700; text-transform: uppercase;
        background: #e2e8f0; color: #475569; padding: 2px 6px; border-radius: 99px; margin-left: 8px; vertical-align: middle;
      }
    `;
    document.head.appendChild(style);
  }

  function getEmpCard(){
    var title = $('empFormTitle');
    return title ? title.closest('.card') : null;
  }

  function setEmpFormDisabled(disabled){
    var ids = ['empNombre','empDni','empCuil','empNac','empTel','empIng','empPuesto','empSueldo','empDom','empObs'];
    ids.forEach(function(id){
      var el = $(id);
      if (el) el.disabled = disabled;
    });
    var card = getEmpCard();
    if (card) {
      if (disabled) card.classList.add('emp-readonly-box');
      else card.classList.remove('emp-readonly-box');
    }
  }

  function setEmpReadonlyTitle(emp){
    var title = $('empFormTitle');
    if (title) {
      var nombre = emp ? esc(emp.nombre || '') : '';
      title.innerHTML = 'Datos del empleado: ' + nombre + ' <span class="emp-readonly-badge">Solo lectura</span>';
    }
  }

  function setEmpEditTitle(emp){
    var title = $('empFormTitle');
    if (title) {
      var nombre = emp ? esc(emp.nombre || '') : '';
      title.innerHTML = 'Editando empleado: ' + nombre;
    }
  }

  function updateEmpButtons(){
    var editBtn = $('empEditarBtn');
    var guardarBtn = $('empGuardarBtn');
    var cancelBtn = $('empCancelarBtn');
    var elimBtn = $('empEliminar');
    if (!editBtn || !guardarBtn) return;
    var hasSel = !!(STATE.config && STATE.config.empleadoSeleccionadoId);
    if (empEditMode) {
      editBtn.style.display = 'none';
      guardarBtn.style.display = 'inline-flex';
      if (cancelBtn) cancelBtn.style.display = hasSel ? 'inline-flex' : 'none';
      if (elimBtn) elimBtn.style.display = hasSel ? 'inline-flex' : 'none';
    } else {
      editBtn.style.display = hasSel ? 'inline-flex' : 'none';
      guardarBtn.style.display = 'none';
      if (cancelBtn) cancelBtn.style.display = 'none';
      if (elimBtn) elimBtn.style.display = hasSel ? 'inline-flex' : 'none';
    }
  }

  function setupEmpButtons(){
    var elim = $('empEliminar');
    if (!elim) return;
    var container = elim.parentNode;
    var guardarBtn = container.querySelector('button[onclick="guardarEmpleado()"]');
    if (guardarBtn && !guardarBtn.id) guardarBtn.id = 'empGuardarBtn';

    if (!$('empEditarBtn')) {
      var btn = document.createElement('button');
      btn.className = 'btn btn-secondary';
      btn.id = 'empEditarBtn';
      btn.innerHTML = '<i class="fa-solid fa-pen"></i> Editar empleado';
      btn.onclick = function(){
        if (!STATE.config.empleadoSeleccionadoId) return;
        empEditMode = true;
        var emp = STATE.empleados.find(function(x){ return x.id === STATE.config.empleadoSeleccionadoId; });
        setEmpFormDisabled(false);
        setEmpEditTitle(emp);
        updateEmpButtons();
      };
      if (guardarBtn) container.insertBefore(btn, guardarBtn); else container.appendChild(btn);
    }

    if (!$('empCancelarBtn')) {
      var cancelBtn = document.createElement('button');
      cancelBtn.className = 'btn btn-secondary';
      cancelBtn.id = 'empCancelarBtn';
      cancelBtn.innerHTML = 'Cancelar';
      cancelBtn.style.display = 'none';
      cancelBtn.onclick = function(){
        var id = STATE.config.empleadoSeleccionadoId;
        if (id) window.seleccionarEmpleado(id);
        else window.nuevoEmpleado();
      };
      if (guardarBtn) container.insertBefore(cancelBtn, guardarBtn); else container.appendChild(cancelBtn);
    }
  }

  // Wrappers de empleado
  var origSelEmp = window.seleccionarEmpleado;
  window.seleccionarEmpleado = function(id){
    origSelEmp.apply(this, arguments);
    empEditMode = false;
    var emp = STATE.empleados.find(function(x){ return x.id === id; });
    setEmpFormDisabled(true);
    setEmpReadonlyTitle(emp);
    updateEmpButtons();
    clearEditStates();
  };

  var origNuevoEmp = window.nuevoEmpleado;
  window.nuevoEmpleado = function(){
    origNuevoEmp.apply(this, arguments);
    empEditMode = true;
    setEmpFormDisabled(false);
    var title = $('empFormTitle');
    if (title) title.textContent = 'Nuevo empleado';
    updateEmpButtons();
    clearEditStates();
  };

  // Recibos / pagos / horas extra (edicion)
  function resetReciboBtn(){
    var btn = document.querySelector('button[onclick="guardarRecibo()"]');
    if (btn) btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Guardar recibo';
  }
  function resetPagoBtn(){
    var btn = document.querySelector('button[onclick="guardarPagoEmpleado()"]');
    if (btn) btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Registrar transferencia';
  }
  function resetHeBtn(){
    var btn = document.querySelector('button[onclick="agregarHoraExtra()"]');
    if (btn) btn.innerHTML = '<i class="fa-solid fa-plus"></i> Agregar hora extra';
  }
  function clearEditStates(){
    reciboEditId = null; pagoEditId = null; heEditId = null;
    resetReciboBtn(); resetPagoBtn(); resetHeBtn();
  }

  window.__editarRecibo = function(id){
    var r = STATE.recibos.find(function(x){ return x.id === id; });
    if (!r) return;
    if (typeof llenarSelectPeriodos === 'function') llenarSelectPeriodos();
    var sel = $('recPeriodo');
    if (sel) {
      var opt = Array.from(sel.options).find(function(o){ return o.value === r.periodo; });
      if (!opt) { var o = document.createElement('option'); o.value = r.periodo; o.textContent = r.periodo; sel.appendChild(o); }
      sel.value = r.periodo;
    }
    $('recFecha').value = r.fecha || '';
    $('recNeto').value = r.neto || '';
    $('recBruto').value = r.bruto || '';
    $('recDesc').value = r.descuentos || '';
    $('recCosto').value = r.costoEmpleador || '';
    reciboEditId = r.id;
    var btn = document.querySelector('button[onclick="guardarRecibo()"]');
    if (btn) btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Actualizar recibo';
    setupReciboCancelBtn(); var _rc=document.getElementById('recCancelarBtn'); if(_rc) _rc.style.display='block';
  };

  var origGuardarRecibo = window.guardarRecibo;
  window.guardarRecibo = async function(){
    if (reciboEditId) {
      var emp = (typeof empleadoActual === 'function') ? empleadoActual() : null;
      if (!emp) return toast('Seleccioná un empleado','err');
      var r = STATE.recibos.find(function(x){ return x.id === reciboEditId; });
      if (r) {
        var periodo = $('recPeriodo').value;
        var fecha = $('recFecha').value || today();
        var neto = N($('recNeto').value);
        if (!periodo) return toast('Elegí el período','err');
        if (!(neto > 0)) return toast('Ingresá el neto','err');
        r.periodo = periodo; r.fecha = fecha; r.neto = neto;
        r.bruto = N($('recBruto').value); r.descuentos = N($('recDesc').value); r.costoEmpleador = N($('recCosto').value);
        var inp = $('recArchivo');
        if (inp && inp.files && inp.files[0]) {
          if (!r.archivoId) r.archivoId = r.id + '_file';
          try { await guardarArchivo(r.archivoId, inp.files[0]); } catch(e){}
        }
        save(['recibos']);
        ['recFecha','recNeto','recBruto','recDesc','recCosto'].forEach(function(id2){ var el=$(id2); if(el) el.value=''; });
        if (inp) inp.value = '';
        reciboEditId = null; resetReciboBtn(); var _rc2=document.getElementById('recCancelarBtn'); if(_rc2) _rc2.style.display='none';
        if (typeof renderDashEmpleado === 'function') renderDashEmpleado();
        if (typeof actualizarContadores === 'function') actualizarContadores();
        if (typeof llenarSelectRecibosParaPago === 'function') llenarSelectRecibosParaPago();
        toast('Recibo actualizado','ok');
      }
      return;
    }
    return origGuardarRecibo.apply(this, arguments);
  };

  window.__editarPago = function(id){
    var p = STATE.pagosEmpleado.find(function(x){ return x.id === id; });
    if (!p) return;
    if (typeof llenarSelectRecibosParaPago === 'function') llenarSelectRecibosParaPago();
    if (typeof llenarSelectCuentasPago === 'function') llenarSelectCuentasPago();
    var selRec = $('pagoRecibo');
    if (selRec) {
      if (p.reciboId && !Array.from(selRec.options).some(function(o){ return o.value === p.reciboId; })) {
        var o = document.createElement('option'); o.value = p.reciboId; o.textContent = p.reciboId; selRec.appendChild(o);
      }
      selRec.value = p.reciboId || '';
    }
    $('pagoFecha').value = p.fecha || '';
    $('pagoImporte').value = p.importe || '';
    var selCta = $('pagoCuenta');
    if (selCta) {
      if (p.cuentaId && !Array.from(selCta.options).some(function(o){ return o.value === p.cuentaId; })) {
        var oc = document.createElement('option'); oc.value = p.cuentaId; oc.textContent = p.cuentaId; selCta.appendChild(oc);
      }
      selCta.value = p.cuentaId || '';
    }
    $('pagoConcepto').value = p.concepto || '';
    pagoEditId = p.id;
    var btn = document.querySelector('button[onclick="guardarPagoEmpleado()"]');
    if (btn) btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Actualizar transferencia';
    setupPagoCancelBtn(); var _pc=document.getElementById('pagoCancelarBtn'); if(_pc) _pc.style.display='block';
  };

  var origGuardarPago = window.guardarPagoEmpleado;
  window.guardarPagoEmpleado = async function(){
    if (pagoEditId) {
      var emp = (typeof empleadoActual === 'function') ? empleadoActual() : null;
      if (!emp) return toast('Seleccioná un empleado','err');
      var p = STATE.pagosEmpleado.find(function(x){ return x.id === pagoEditId; });
      if (p) {
        var old = { reciboId: p.reciboId, fecha: p.fecha, importe: p.importe, cuentaId: p.cuentaId };
        var reciboId = $('pagoRecibo').value || null;
        var fecha = $('pagoFecha').value || today();
        var importe = N($('pagoImporte').value);
        var cuentaId = $('pagoCuenta').value;
        if (!(importe > 0)) return toast('Ingresá el importe','err');
        if (!cuentaId) return toast('Elegí la cuenta bancaria','err');
        var concepto = $('pagoConcepto').value.trim() || ('Sueldo a ' + emp.nombre);
        p.reciboId = reciboId; p.fecha = fecha; p.importe = importe; p.cuentaId = cuentaId; p.concepto = concepto;
        var inp = $('pagoArchivo');
        if (inp && inp.files && inp.files[0]) {
          if (!p.archivoId) p.archivoId = p.id + '_file';
          try { await guardarArchivo(p.archivoId, inp.files[0]); } catch(e){}
        }
        var mb = STATE.movBancos.find(function(m){
          return m.empleadoId === p.empleadoId && m.reciboId === old.reciboId && m.importe === old.importe && m.fecha === old.fecha && m.cuentaId === old.cuentaId;
        });
        if (mb) {
          mb.reciboId = p.reciboId; mb.fecha = p.fecha; mb.importe = p.importe; mb.cuentaId = p.cuentaId;
          mb.concepto = 'Pago sueldo · ' + emp.nombre;
        }
        save(['pagosEmpleado','movBancos']);
        ['pagoFecha','pagoImporte','pagoConcepto'].forEach(function(id2){ var el=$(id2); if(el) el.value=''; });
        if (inp) inp.value = '';
        pagoEditId = null; resetPagoBtn(); var _pc2=document.getElementById('pagoCancelarBtn'); if(_pc2) _pc2.style.display='none';
        if (typeof renderDashEmpleado === 'function') renderDashEmpleado();
        if (typeof actualizarContadores === 'function') actualizarContadores();
        if (typeof llenarSelectRecibosParaPago === 'function') llenarSelectRecibosParaPago();
        if (typeof renderFinBancos === 'function') renderFinBancos();
        toast('Transferencia actualizada','ok');
      }
      return;
    }
    return origGuardarPago.apply(this, arguments);
  };

  window.__editarHoraExtra = function(id){
    var h = STATE.horasExtras.find(function(x){ return x.id === id; });
    if (!h) return;
    $('heFecha').value = h.fecha || '';
    $('heTipo').value = h.tipo || 50;
    $('heHoras').value = h.horas || '';
    $('heObs').value = h.observacion || '';
    heEditId = h.id;
    var btn = document.querySelector('button[onclick="agregarHoraExtra()"]');
    if (btn) btn.innerHTML = '<i class="fa-solid fa-plus"></i> Actualizar hora extra';
    setupHeCancelBtn(); var _hc=document.getElementById('heCancelarBtn'); if(_hc) _hc.style.display='block';
  };

  var origAgregarHE = window.agregarHoraExtra;
  window.agregarHoraExtra = function(){
    if (heEditId) {
      var emp = (typeof empleadoActual === 'function') ? empleadoActual() : null;
      if (!emp) return toast('Seleccioná un empleado','err');
      var h = STATE.horasExtras.find(function(x){ return x.id === heEditId; });
      if (h) {
        var fecha = $('heFecha').value || today();
        var tipo = parseInt($('heTipo').value) || 50;
        var horas = N($('heHoras').value);
        if (!(horas > 0)) return toast('Ingresá las horas','err');
        var f = new Date(fecha + 'T12:00:00');
        h.fecha = fecha; h.tipo = tipo; h.horas = horas; h.quincena = f.getDate() <= 15 ? 1 : 2;
        h.observacion = $('heObs').value.trim();
        save(['horasExtras']);
        $('heHoras').value = ''; $('heObs').value = '';
        heEditId = null; resetHeBtn(); var _hc2=document.getElementById('heCancelarBtn'); if(_hc2) _hc2.style.display='none';
        if (typeof renderHorasExtras === 'function') renderHorasExtras();
        toast('Hora extra actualizada','ok');
      }
      return;
    }
    return origAgregarHE.apply(this, arguments);
  };

  
  // CANCEL_EDIT_PATCH — Botones Cancelar en recibos, pagos y horas extra
  function setupReciboCancelBtn(){
    var guardar = document.querySelector('button[onclick="guardarRecibo()"]');
    if (!guardar || document.getElementById('recCancelarBtn')) return;
    var btn = document.createElement('button');
    btn.className = 'btn btn-secondary w-full mt-2';
    btn.id = 'recCancelarBtn';
    btn.innerHTML = 'Cancelar edición';
    btn.style.display = 'none';
    btn.onclick = function(){
      ['recFecha','recNeto','recBruto','recDesc','recCosto'].forEach(function(id){ var el=document.getElementById(id); if(el) el.value=''; });
      var inp = document.getElementById('recArchivo'); if (inp) inp.value = '';
      reciboEditId = null;
      resetReciboBtn();
      btn.style.display = 'none';
    };
    guardar.parentNode.insertBefore(btn, guardar.nextSibling);
  }
  function setupPagoCancelBtn(){
    var guardar = document.querySelector('button[onclick="guardarPagoEmpleado()"]');
    if (!guardar || document.getElementById('pagoCancelarBtn')) return;
    var btn = document.createElement('button');
    btn.className = 'btn btn-secondary w-full mt-2';
    btn.id = 'pagoCancelarBtn';
    btn.innerHTML = 'Cancelar edición';
    btn.style.display = 'none';
    btn.onclick = function(){
      ['pagoFecha','pagoImporte','pagoConcepto'].forEach(function(id){ var el=document.getElementById(id); if(el) el.value=''; });
      var inp = document.getElementById('pagoArchivo'); if (inp) inp.value = '';
      var s1 = document.getElementById('pagoRecibo'); if (s1) s1.value = '';
      var s2 = document.getElementById('pagoCuenta'); if (s2) s2.value = '';
      pagoEditId = null;
      resetPagoBtn();
      btn.style.display = 'none';
    };
    guardar.parentNode.insertBefore(btn, guardar.nextSibling);
  }
  function setupHeCancelBtn(){
    var guardar = document.querySelector('button[onclick="agregarHoraExtra()"]');
    if (!guardar || document.getElementById('heCancelarBtn')) return;
    var btn = document.createElement('button');
    btn.className = 'btn btn-secondary w-full mt-2';
    btn.id = 'heCancelarBtn';
    btn.innerHTML = 'Cancelar edición';
    btn.style.display = 'none';
    btn.onclick = function(){
      ['heFecha','heHoras','heObs'].forEach(function(id){ var el=document.getElementById(id); if(el) el.value=''; });
      var t = document.getElementById('heTipo'); if (t) t.value = '50';
      heEditId = null;
      resetHeBtn();
      btn.style.display = 'none';
    };
    guardar.parentNode.insertBefore(btn, guardar.nextSibling);
  }
  function setupAllCancelBtns(){
    setupReciboCancelBtn();
    setupPagoCancelBtn();
    setupHeCancelBtn();
  }

function injectReciboEditButtons(){
    var cont = $('empDashDetalle');
    if (!cont) return;
    cont.querySelectorAll('button[onclick^="eliminarRecibo("]').forEach(function(delBtn){
      if (delBtn.previousElementSibling && delBtn.previousElementSibling.classList.contains('btn-edit-recibo')) return;
      var m = (delBtn.getAttribute('onclick') || '').match(/eliminarRecibo\('([^']+)'\)/);
      if (!m) return;
      var btn = document.createElement('button');
      btn.className = 'btn btn-secondary btn-sm btn-edit-recibo';
      btn.innerHTML = '<i class="fa-solid fa-pen"></i>';
      btn.title = 'Editar recibo';
      btn.onclick = function(){ window.__editarRecibo(m[1]); };
      delBtn.parentNode.insertBefore(btn, delBtn);
    });
  }

  function injectPagoEditButtons(modal){
    if (!modal) return;
    modal.querySelectorAll('button[data-accion="del-pago"]').forEach(function(delBtn){
      if (delBtn.previousElementSibling && delBtn.previousElementSibling.classList.contains('btn-edit-pago')) return;
      var id = delBtn.dataset.id;
      if (!id) return;
      var btn = document.createElement('button');
      btn.className = 'btn btn-secondary btn-sm btn-edit-pago';
      btn.innerHTML = '<i class="fa-solid fa-pen"></i>';
      btn.title = 'Editar transferencia';
      btn.onclick = function(){ window.__editarPago(id); modal.remove(); };
      delBtn.parentNode.insertBefore(btn, delBtn);
    });
  }

  function injectHoraExtraEditButtons(){
    var lista = $('heLista');
    if (!lista) return;
    lista.querySelectorAll('button[onclick^="eliminarHoraExtra("]').forEach(function(delBtn){
      if (delBtn.previousElementSibling && delBtn.previousElementSibling.classList.contains('btn-edit-he')) return;
      var m = (delBtn.getAttribute('onclick') || '').match(/eliminarHoraExtra\('([^']+)'\)/);
      if (!m) return;
      var btn = document.createElement('button');
      btn.className = 'btn btn-secondary btn-sm btn-edit-he';
      btn.innerHTML = '<i class="fa-solid fa-pen"></i>';
      btn.title = 'Editar hora extra';
      btn.onclick = function(){ window.__editarHoraExtra(m[1]); };
      delBtn.parentNode.insertBefore(btn, delBtn);
    });
  }

  var origRenderDash = window.renderDashEmpleado;
  window.renderDashEmpleado = function(){
    origRenderDash.apply(this, arguments);
    setTimeout(injectReciboEditButtons, 50);
  };
  var origRenderHE = window.renderHorasExtras;
  window.renderHorasExtras = function(){
    origRenderHE.apply(this, arguments);
    setTimeout(injectHoraExtraEditButtons, 50);
  };
  var origAbrirCarpeta = window.abrirCarpeta;
  window.abrirCarpeta = function(tipo){
    origAbrirCarpeta.apply(this, arguments);
    if (tipo === 'pagos') {
      setTimeout(function(){
        var modals = document.querySelectorAll('.modal-bg');
        if (modals.length) injectPagoEditButtons(modals[modals.length - 1]);
      }, 50);
    }
  };

  function init(){
    setupEmpButtons(); setupAllCancelBtns();
    if (!STATE.config.empleadoSeleccionadoId) {
      empEditMode = true;
      setEmpFormDisabled(false);
    } else {
      empEditMode = false;
      var emp = STATE.empleados.find(function(x){ return x.id === STATE.config.empleadoSeleccionadoId; });
      setEmpFormDisabled(true);
      setEmpReadonlyTitle(emp);
    }
    updateEmpButtons();
    setTimeout(function(){ injectReciboEditButtons(); injectHoraExtraEditButtons(); }, 800);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  setInterval(function(){
    try { injectReciboEditButtons(); injectHoraExtraEditButtons(); setupAllCancelBtns(); } catch(_){}
  }, 2000);
})();
// ===== FIN MÓDULO EMPLEADOS =====