// ===== MÓDULO EMPLEADOS: edición controlada y edición de recibos/pagos/horas extra =====
(function(){
  var empEditMode = true;
  var reciboEditId = null;
  var pagoEditId = null;
  var heEditId = null;

  function $(id){ return document.getElementById(id); }

  function setEmpFormDisabled(disabled){
    var ids = ['empNombre','empDni','empCuil','empNac','empTel','empIng','empPuesto','empSueldo','empDom','empObs'];
    ids.forEach(function(id){
      var el = $(id);
      if (el) el.disabled = disabled;
    });
  }

  function updateEmpButtons(){
    var editBtn = $('empEditarBtn');
    var guardarBtn = $('empGuardarBtn');
    var elimBtn = $('empEliminar');
    if (!editBtn || !guardarBtn) return;
    var hasSel = !!(STATE.config && STATE.config.empleadoSeleccionadoId);
    if (empEditMode) {
      editBtn.style.display = 'none';
      guardarBtn.style.display = 'inline-flex';
      elimBtn.style.display = hasSel ? 'inline-flex' : 'none';
    } else {
      editBtn.style.display = hasSel ? 'inline-flex' : 'none';
      guardarBtn.style.display = 'none';
      elimBtn.style.display = hasSel ? 'inline-flex' : 'none';
    }
  }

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
    reciboEditId = null;
    pagoEditId = null;
    heEditId = null;
    resetReciboBtn();
    resetPagoBtn();
    resetHeBtn();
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
      btn.style.display = 'none';
      btn.onclick = function(){
        if (!STATE.config.empleadoSeleccionadoId) return;
        empEditMode = true;
        setEmpFormDisabled(false);
        updateEmpButtons();
      };
      if (guardarBtn) container.insertBefore(btn, guardarBtn);
      else container.appendChild(btn);
    }
  }

  // Wrap seleccionarEmpleado
  var origSelEmp = window.seleccionarEmpleado;
  window.seleccionarEmpleado = function(id){
    origSelEmp.apply(this, arguments);
    empEditMode = false;
    setEmpFormDisabled(true);
    updateEmpButtons();
    clearEditStates();
  };

  // Wrap nuevoEmpleado
  var origNuevoEmp = window.nuevoEmpleado;
  window.nuevoEmpleado = function(){
    origNuevoEmp.apply(this, arguments);
    empEditMode = true;
    setEmpFormDisabled(false);
    updateEmpButtons();
    clearEditStates();
  };

  // ==== RECIBOS ====
  window.__editarRecibo = function(id){
    var r = STATE.recibos.find(function(x){ return x.id === id; });
    if (!r) return;
    if (typeof llenarSelectPeriodos === 'function') llenarSelectPeriodos();
    var sel = $('recPeriodo');
    if (sel) {
      var opt = Array.from(sel.options).find(function(o){ return o.value === r.periodo; });
      if (!opt) {
        var o = document.createElement('option');
        o.value = r.periodo; o.textContent = r.periodo;
        sel.appendChild(o);
      }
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
  };

  var origGuardarRecibo = window.guardarRecibo;
  window.guardarRecibo = async function(){
    if (reciboEditId) {
      await actualizarRecibo(reciboEditId);
      return;
    }
    return origGuardarRecibo.apply(this, arguments);
  };

  async function actualizarRecibo(id){
    var emp = (typeof empleadoActual === 'function') ? empleadoActual() : null;
    if (!emp) return toast('Seleccioná un empleado','err');
    var r = STATE.recibos.find(function(x){ return x.id === id; });
    if (!r) return;
    var periodo = $('recPeriodo').value;
    var fecha = $('recFecha').value || today();
    var neto = N($('recNeto').value);
    if (!periodo) return toast('Elegí el período','err');
    if (!(neto > 0)) return toast('Ingresá el neto','err');
    r.periodo = periodo;
    r.fecha = fecha;
    r.neto = neto;
    r.bruto = N($('recBruto').value);
    r.descuentos = N($('recDesc').value);
    r.costoEmpleador = N($('recCosto').value);
    var inp = $('recArchivo');
    if (inp && inp.files && inp.files[0]){
      if (!r.archivoId) r.archivoId = r.id + '_file';
      try { await guardarArchivo(r.archivoId, inp.files[0]); } catch(e){ console.error(e); }
    }
    save(['recibos']);
    ['recFecha','recNeto','recBruto','recDesc','recCosto'].forEach(function(id2){ var el=$(id2); if(el) el.value=''; });
    if (inp) inp.value = '';
    reciboEditId = null;
    resetReciboBtn();
    if (typeof renderDashEmpleado === 'function') renderDashEmpleado();
    if (typeof actualizarContadores === 'function') actualizarContadores();
    if (typeof llenarSelectRecibosParaPago === 'function') llenarSelectRecibosParaPago();
    toast('Recibo actualizado','ok');
  }

  // ==== PAGOS ====
  window.__editarPago = function(id){
    var p = STATE.pagosEmpleado.find(function(x){ return x.id === id; });
    if (!p) return;
    if (typeof llenarSelectRecibosParaPago === 'function') llenarSelectRecibosParaPago();
    if (typeof llenarSelectCuentasPago === 'function') llenarSelectCuentasPago();
    var selRec = $('pagoRecibo');
    if (selRec) {
      if (p.reciboId) {
        var opt = Array.from(selRec.options).find(function(o){ return o.value === p.reciboId; });
        if (!opt) {
          var o = document.createElement('option');
          o.value = p.reciboId; o.textContent = p.reciboId;
          selRec.appendChild(o);
        }
      }
      selRec.value = p.reciboId || '';
    }
    $('pagoFecha').value = p.fecha || '';
    $('pagoImporte').value = p.importe || '';
    var selCta = $('pagoCuenta');
    if (selCta) {
      var optC = Array.from(selCta.options).find(function(o){ return o.value === p.cuentaId; });
      if (!optC && p.cuentaId) {
        var oc = document.createElement('option');
        oc.value = p.cuentaId; oc.textContent = p.cuentaId;
        selCta.appendChild(oc);
      }
      selCta.value = p.cuentaId || '';
    }
    $('pagoConcepto').value = p.concepto || '';
    pagoEditId = p.id;
    var btn = document.querySelector('button[onclick="guardarPagoEmpleado()"]');
    if (btn) btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Actualizar transferencia';
  };

  var origGuardarPago = window.guardarPagoEmpleado;
  window.guardarPagoEmpleado = async function(){
    if (pagoEditId) {
      await actualizarPago(pagoEditId);
      return;
    }
    return origGuardarPago.apply(this, arguments);
  };

  async function actualizarPago(id){
    var emp = (typeof empleadoActual === 'function') ? empleadoActual() : null;
    if (!emp) return toast('Seleccioná un empleado','err');
    var p = STATE.pagosEmpleado.find(function(x){ return x.id === id; });
    if (!p) return;
    var old = { reciboId: p.reciboId, fecha: p.fecha, importe: p.importe, cuentaId: p.cuentaId };
    var reciboId = $('pagoRecibo').value || null;
    var fecha = $('pagoFecha').value || today();
    var importe = N($('pagoImporte').value);
    var cuentaId = $('pagoCuenta').value;
    if (!(importe > 0)) return toast('Ingresá el importe','err');
    if (!cuentaId) return toast('Elegí la cuenta bancaria','err');
    var concepto = $('pagoConcepto').value.trim() || ('Sueldo a ' + emp.nombre);
    p.reciboId = reciboId;
    p.fecha = fecha;
    p.importe = importe;
    p.cuentaId = cuentaId;
    p.concepto = concepto;
    var inp = $('pagoArchivo');
    if (inp && inp.files && inp.files[0]){
      if (!p.archivoId) p.archivoId = p.id + '_file';
      try { await guardarArchivo(p.archivoId, inp.files[0]); } catch(e){ console.error(e); }
    }
    var mb = STATE.movBancos.find(function(m){
      return m.empleadoId === p.empleadoId && m.reciboId === old.reciboId && m.importe === old.importe && m.fecha === old.fecha && m.cuentaId === old.cuentaId;
    });
    if (mb) {
      mb.reciboId = p.reciboId;
      mb.fecha = p.fecha;
      mb.importe = p.importe;
      mb.cuentaId = p.cuentaId;
      mb.concepto = 'Pago sueldo · ' + emp.nombre;
    }
    save(['pagosEmpleado','movBancos']);
    ['pagoFecha','pagoImporte','pagoConcepto'].forEach(function(id2){ var el=$(id2); if(el) el.value=''; });
    if (inp) inp.value = '';
    pagoEditId = null;
    resetPagoBtn();
    if (typeof renderDashEmpleado === 'function') renderDashEmpleado();
    if (typeof actualizarContadores === 'function') actualizarContadores();
    if (typeof llenarSelectRecibosParaPago === 'function') llenarSelectRecibosParaPago();
    if (typeof renderFinBancos === 'function') renderFinBancos();
    toast('Transferencia actualizada','ok');
  }

  // ==== HORAS EXTRA ====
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
  };

  var origAgregarHE = window.agregarHoraExtra;
  window.agregarHoraExtra = function(){
    if (heEditId) {
      actualizarHoraExtra(heEditId);
      return;
    }
    return origAgregarHE.apply(this, arguments);
  };

  function actualizarHoraExtra(id){
    var emp = (typeof empleadoActual === 'function') ? empleadoActual() : null;
    if (!emp) return toast('Seleccioná un empleado','err');
    var h = STATE.horasExtras.find(function(x){ return x.id === id; });
    if (!h) return;
    var fecha = $('heFecha').value || today();
    var tipo = parseInt($('heTipo').value) || 50;
    var horas = N($('heHoras').value);
    if (!(horas > 0)) return toast('Ingresá las horas','err');
    var f = new Date(fecha + 'T12:00:00');
    var quincena = f.getDate() <= 15 ? 1 : 2;
    h.fecha = fecha;
    h.tipo = tipo;
    h.horas = horas;
    h.quincena = quincena;
    h.observacion = $('heObs').value.trim();
    save(['horasExtras']);
    $('heHoras').value = ''; $('heObs').value = '';
    heEditId = null;
    resetHeBtn();
    if (typeof renderHorasExtras === 'function') renderHorasExtras();
    toast('Hora extra actualizada','ok');
  }

  // ==== INJECT EDIT BUTTONS ====
  function injectReciboEditButtons(){
    var cont = $('empDashDetalle');
    if (!cont) return;
    var btns = cont.querySelectorAll('button[onclick^="eliminarRecibo("]');
    btns.forEach(function(delBtn){
      if (delBtn.previousElementSibling && delBtn.previousElementSibling.classList.contains('btn-edit-recibo')) return;
      var onclick = delBtn.getAttribute('onclick') || '';
      var m = onclick.match(/eliminarRecibo\('([^']+)'\)/);
      if (!m) return;
      var id = m[1];
      var btn = document.createElement('button');
      btn.className = 'btn btn-secondary btn-sm btn-edit-recibo';
      btn.innerHTML = '<i class="fa-solid fa-pen"></i>';
      btn.title = 'Editar recibo';
      btn.onclick = function(){ window.__editarRecibo(id); };
      delBtn.parentNode.insertBefore(btn, delBtn);
    });
  }

  function injectPagoEditButtons(modal){
    if (!modal) return;
    var btns = modal.querySelectorAll('button[data-accion="del-pago"]');
    btns.forEach(function(delBtn){
      if (delBtn.previousElementSibling && delBtn.previousElementSibling.classList.contains('btn-edit-pago')) return;
      var id = delBtn.dataset.id;
      if (!id) return;
      var btn = document.createElement('button');
      btn.className = 'btn btn-secondary btn-sm btn-edit-pago';
      btn.innerHTML = '<i class="fa-solid fa-pen"></i>';
      btn.title = 'Editar transferencia';
      btn.onclick = function(){
        window.__editarPago(id);
        modal.remove();
      };
      delBtn.parentNode.insertBefore(btn, delBtn);
    });
  }

  function injectHoraExtraEditButtons(){
    var lista = $('heLista');
    if (!lista) return;
    var btns = lista.querySelectorAll('button[onclick^="eliminarHoraExtra("]');
    btns.forEach(function(delBtn){
      if (delBtn.previousElementSibling && delBtn.previousElementSibling.classList.contains('btn-edit-he')) return;
      var onclick = delBtn.getAttribute('onclick') || '';
      var m = onclick.match(/eliminarHoraExtra\('([^']+)'\)/);
      if (!m) return;
      var id = m[1];
      var btn = document.createElement('button');
      btn.className = 'btn btn-secondary btn-sm btn-edit-he';
      btn.innerHTML = '<i class="fa-solid fa-pen"></i>';
      btn.title = 'Editar hora extra';
      btn.onclick = function(){ window.__editarHoraExtra(id); };
      delBtn.parentNode.insertBefore(btn, delBtn);
    });
  }

  // Wrap render functions to inject buttons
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
        var last = modals[modals.length - 1];
        if (last) injectPagoEditButtons(last);
      }, 50);
    }
  };

  // Init
  function init(){
    setupEmpButtons();
    if (!STATE.config.empleadoSeleccionadoId) {
      empEditMode = true;
      setEmpFormDisabled(false);
    } else {
      empEditMode = false;
      setEmpFormDisabled(true);
    }
    updateEmpButtons();
    setTimeout(function(){
      injectReciboEditButtons();
      injectHoraExtraEditButtons();
    }, 800);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  setInterval(function(){
    try { injectReciboEditButtons(); injectHoraExtraEditButtons(); } catch(_){}
  }, 2000);

})();
// ===== FIN MÓDULO EMPLEADOS =====