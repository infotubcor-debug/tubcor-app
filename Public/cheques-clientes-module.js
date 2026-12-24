// ===== MÓDULO eCHEQS EDIT + CLIENTES SOLO LECTURA =====
(function(){
  var echeqEditId = null;
  var cliEditMode = true;

  function $(id){ return document.getElementById(id); }

  // CSS para clientes en solo lectura
  if (!document.getElementById('cliReadonlyCSS')) {
    var style = document.createElement('style');
    style.id = 'cliReadonlyCSS';
    style.textContent = `
      .cli-readonly-box input:disabled, .cli-readonly-box select:disabled, .cli-readonly-box textarea:disabled {
        background-color:#f1f5f9!important; color:#475569!important; border-color:#cbd5e1!important;
        cursor:not-allowed!important; opacity:.95;
      }
      .cli-readonly-badge { display:inline-block; font-size:9px; font-weight:700; text-transform:uppercase;
        background:#e2e8f0; color:#475569; padding:2px 6px; border-radius:99px; margin-left:8px; vertical-align:middle; }
    `;
    document.head.appendChild(style);
  }

  // ---------- eCHEQS: edición ----------
  function injectEcheqEditButtons(){
    var tbody = document.getElementById('ecLista');
    if (!tbody) return;
    tbody.querySelectorAll('button[onclick^="eliminarEcheq("]').forEach(function(delBtn){
      if (delBtn.previousElementSibling && delBtn.previousElementSibling.classList.contains('btn-edit-echeq')) return;
      var m = (delBtn.getAttribute('onclick') || '').match(/eliminarEcheq\('([^']+)'\)/);
      if (!m) return;
      var btn = document.createElement('button');
      btn.className = 'btn btn-secondary btn-sm btn-edit-echeq';
      btn.innerHTML = '<i class="fa-solid fa-pen"></i>';
      btn.title = 'Editar eCheq';
      btn.onclick = function(){ window.__editarEcheq(m[1]); };
      delBtn.parentNode.insertBefore(btn, delBtn);
    });
  }

  
  // CANCEL_EDIT_PATCH — Cancelar edición de eCheq
  function setupEcheqCancelBtn(){
    var guardar = document.querySelector('button[onclick="guardarEcheq()"]');
    if (!guardar) return;
    if (document.getElementById('ecCancelarEditBtn')) return;
    var btn = document.createElement('button');
    btn.className = 'btn btn-secondary w-full mt-2';
    btn.id = 'ecCancelarEditBtn';
    btn.innerHTML = 'Cancelar edición';
    btn.style.display = 'none';
    btn.onclick = function(){
      ['ecNumero','ecBanco','ecImporte','ecCuit','ecConcepto','ecEmision','ecVencimiento'].forEach(function(id){
        var el = document.getElementById(id); if (el) el.value = '';
      });
      echeqEditId = null;
      var gb = document.querySelector('button[onclick="guardarEcheq()"]');
      if (gb) gb.innerHTML = '<i class="fa-solid fa-plus"></i> Agregar a cartera';
      btn.style.display = 'none';
    };
    guardar.parentNode.insertBefore(btn, guardar.nextSibling);
  }
  function showEcheqCancelBtn(){
    setupEcheqCancelBtn();
    var b = document.getElementById('ecCancelarEditBtn'); if (b) b.style.display = 'block';
  }
  function hideEcheqCancelBtn(){
    var b = document.getElementById('ecCancelarEditBtn'); if (b) b.style.display = 'none';
  }

window.__editarEcheq = function(id){
    var e = (STATE.echeqs || []).find(function(x){ return x.id === id; });
    if (!e) return;
    $('ecNumero').value = e.numero || '';
    $('ecBanco').value = e.banco || '';
    $('ecImporte').value = e.importe || '';
    $('ecEmision').value = e.emision || '';
    $('ecVencimiento').value = e.vencimiento || '';
    $('ecCuit').value = e.cuit || '';
    $('ecConcepto').value = e.concepto || '';
    echeqEditId = e.id;
    var btn = document.querySelector('button[onclick="guardarEcheq()"]');
    if (btn) btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Actualizar eCheq';
    showEcheqCancelBtn();
    var card = $('ecNumero') ? $('ecNumero').closest('.card') : null;
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  var origGuardarEcheq = window.guardarEcheq;
  window.guardarEcheq = function(){
    if (!echeqEditId) return origGuardarEcheq.apply(this, arguments);

    var e = (STATE.echeqs || []).find(function(x){ return x.id === echeqEditId; });
    if (!e) { echeqEditId = null; return origGuardarEcheq.apply(this, arguments); }

    var numero = $('ecNumero').value.trim();
    var banco = $('ecBanco').value.trim();
    var importe = N($('ecImporte').value);
    var emision = $('ecEmision').value || today();
    var venc = $('ecVencimiento').value;
    var cuit = $('ecCuit').value.trim();
    var concepto = $('ecConcepto').value.trim();

    if (!numero) return toast('Ingresá el N° de eCheq','err');
    if (!banco) return toast('Ingresá el banco emisor','err');
    if (!(importe > 0)) return toast('Ingresá el importe','err');
    if (!venc) return toast('Ingresá el vencimiento','err');
    if ((STATE.echeqs || []).some(function(x){ return x.id !== e.id && x.numero === numero; }))
      return toast('Ya existe un eCheq con ese número','err');

    e.numero = numero;
    e.banco = banco;
    e.importe = importe;
    e.emision = emision;
    e.vencimiento = venc;
    e.cuit = cuit;
    e.concepto = concepto;

    // Si el eCheq ya generó un ingreso bancario, actualizamos ese movimiento
    var mov = (STATE.movBancos || []).find(function(m){ return m.echeqId === e.id; });
    if (mov) {
      mov.importe = importe;
      mov.concepto = 'Acreditación eCheq ' + numero + ' · ' + (concepto || banco);
    }

    save(['echeqs', 'movBancos']);
    ['ecNumero','ecBanco','ecImporte','ecCuit','ecConcepto','ecEmision','ecVencimiento'].forEach(function(id){
      var el = $(id); if (el) el.value = '';
    });
    echeqEditId = null;
    var btn = document.querySelector('button[onclick="guardarEcheq()"]');
    if (btn) btn.innerHTML = '<i class="fa-solid fa-plus"></i> Agregar a cartera';

    if (typeof renderFinEcheqs === 'function') renderFinEcheqs();
    if (typeof renderFinBancos === 'function') renderFinBancos();
    if (typeof renderFinanzas === 'function') renderFinanzas();
    toast('eCheq actualizado','ok');
  };

  var origRenderEcheqs = window.renderFinEcheqs;
  if (typeof origRenderEcheqs === 'function' && !origRenderEcheqs.__ecEditWrapped) {
    window.renderFinEcheqs = function(){
      var r = origRenderEcheqs.apply(this, arguments);
      setTimeout(injectEcheqEditButtons, 20);
      return r;
    };
    window.renderFinEcheqs.__ecEditWrapped = true;
  }

  // ---------- CLIENTES: solo lectura + editar ----------
  function getCliCard(){
    var t = $('cliFormTitle');
    return t ? t.closest('.card') : null;
  }

  function setCliDisabled(disabled){
    var ids = ['cliRazon','cliCuit','cliIva','cliDom','cliLoc','cliProv','cliCp','cliCont','cliTel','cliEmail','cliPago','cliObs'];
    ids.forEach(function(id){ var el = $(id); if (el) el.disabled = disabled; });
    var card = getCliCard();
    if (card) { if (disabled) card.classList.add('cli-readonly-box'); else card.classList.remove('cli-readonly-box'); }
  }

  function setCliTitleReadonly(c){
    var t = $('cliFormTitle');
    if (t) t.innerHTML = 'Datos del cliente: ' + (c ? esc(c.razonSocial||'') : '') + ' <span class="cli-readonly-badge">Solo lectura</span>';
  }
  function setCliTitleEdit(c){
    var t = $('cliFormTitle');
    if (t) t.textContent = 'Editando cliente: ' + (c ? (c.razonSocial||'') : '');
  }

  function updateCliButtons(){
    var editBtn = $('cliEditarBtn');
    var cancelBtn = $('cliCancelarBtn');
    var guardarBtn = $('cliGuardarBtn');
    var elimBtn = $('cliEliminar');
    if (!editBtn || !guardarBtn) return;
    var selected = !!(STATE.config && STATE.config.clienteSeleccionadoId);
    if (cliEditMode) {
      editBtn.style.display = 'none';
      guardarBtn.style.display = 'inline-flex';
      if (cancelBtn) cancelBtn.style.display = selected ? 'inline-flex' : 'none';
      if (elimBtn) elimBtn.style.display = selected ? 'inline-flex' : 'none';
    } else {
      editBtn.style.display = selected ? 'inline-flex' : 'none';
      guardarBtn.style.display = 'none';
      if (cancelBtn) cancelBtn.style.display = 'none';
      if (elimBtn) elimBtn.style.display = selected ? 'inline-flex' : 'none';
    }
  }

  function setupCliButtons(){
    var elim = $('cliEliminar');
    if (!elim) return;
    var container = elim.parentNode;
    var guardarBtn = container.querySelector('button[onclick="guardarCliente()"]');
    if (guardarBtn && !guardarBtn.id) guardarBtn.id = 'cliGuardarBtn';

    if (!$('cliEditarBtn')) {
      var btn = document.createElement('button');
      btn.className = 'btn btn-secondary';
      btn.id = 'cliEditarBtn';
      btn.innerHTML = '<i class="fa-solid fa-pen"></i> Editar cliente';
      btn.onclick = function(){
        if (!STATE.config.clienteSeleccionadoId) return;
        cliEditMode = true;
        var c = (STATE.clientes||[]).find(function(x){ return x.id === STATE.config.clienteSeleccionadoId; });
        setCliDisabled(false);
        setCliTitleEdit(c);
        updateCliButtons();
      };
      if (guardarBtn) container.insertBefore(btn, guardarBtn); else container.appendChild(btn);
    }

    if (!$('cliCancelarBtn')) {
      var cancelBtn = document.createElement('button');
      cancelBtn.className = 'btn btn-secondary';
      cancelBtn.id = 'cliCancelarBtn';
      cancelBtn.innerHTML = 'Cancelar';
      cancelBtn.style.display = 'none';
      cancelBtn.onclick = function(){
        var id = STATE.config.clienteSeleccionadoId;
        if (id) window.cargarCliente(id); else window.nuevoCliente();
      };
      if (guardarBtn) container.insertBefore(cancelBtn, guardarBtn); else container.appendChild(cancelBtn);
    }
  }

  var origCargarCliente = window.cargarCliente;
  window.cargarCliente = function(id){
    var r = origCargarCliente.apply(this, arguments);
    cliEditMode = false;
    var c = (STATE.clientes||[]).find(function(x){ return x.id === id; });
    setCliDisabled(true);
    setCliTitleReadonly(c);
    updateCliButtons();
    return r;
  };

  var origNuevoCliente = window.nuevoCliente;
  window.nuevoCliente = function(){
    var r = origNuevoCliente.apply(this, arguments);
    cliEditMode = true;
    setCliDisabled(false);
    var t = $('cliFormTitle'); if (t) t.textContent = 'Nuevo cliente';
    updateCliButtons();
    return r;
  };

  var origGuardarCliente = window.guardarCliente;
  window.guardarCliente = function(){
    var razon = $('cliRazon') ? $('cliRazon').value.trim() : '';
    var r = origGuardarCliente.apply(this, arguments);
    if (!razon) return r;
    var id = (STATE.config && STATE.config.clienteSeleccionadoId) || ($('cliId') ? $('cliId').value : '');
    if (id) {
      if ($('cliId')) $('cliId').value = id;
      window.cargarCliente(id);
    }
    return r;
  };

  // Inicialización
  function init(){
    setupCliButtons();
    // estado inicial según si hay cliente seleccionado
    var selId = STATE && STATE.config ? STATE.config.clienteSeleccionadoId : null;
    if (selId) {
      var c = (STATE.clientes||[]).find(function(x){ return x.id === selId; });
      if (c) {
        cliEditMode = false;
        setCliDisabled(true);
        setCliTitleReadonly(c);
      }
    } else {
      cliEditMode = true;
      setCliDisabled(false);
    }
    updateCliButtons();
    setTimeout(function(){
      injectEcheqEditButtons();
      setupCliButtons();
      updateCliButtons();
    }, 800);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  setInterval(function(){
    try { injectEcheqEditButtons(); setupEcheqCancelBtn(); setupCliButtons(); updateCliButtons(); } catch(_){}
  }, 2500);
})();
// ===== FIN MÓDULO eCHEQS EDIT + CLIENTES SOLO LECTURA =====