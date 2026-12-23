/* ================================================================
   TUBCOR — Extension v3.0 (limpia)
   - $/kWh y consumo electrico mensual
   - Ayuda memoria
   - Gastos fijos por mes (ancla #anchor-gf)
   - Precios de insumos por mes (ancla #anchor-precios)
   - Evolucion del PE real (Produccion)
   ================================================================ */
(function(){
'use strict';

function $id(id){ return document.getElementById(id); }
function N(v){ const x = parseFloat(v); return Number.isFinite(x) ? x : 0; }
function money(v){ return N(v).toLocaleString('es-AR',{style:'currency',currency:'ARS',maximumFractionDigits:2}); }
function esc(v){ return String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function getState(){ try { return STATE; } catch(e) { return null; } }
function saveState(keys){ try { return save(keys); } catch(e){ return Promise.resolve(); } }
function toastMsg(m, t){ try { toast(m, t); } catch(e){ console.warn(m); } }

function mesActualKey(){
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0');
}

/* ============ $/kWh + kWh/mes ============ */
function inyectarKwh(){
  const costoDiv = $id('precioFlete')?.parentElement?.parentElement;
  if (!costoDiv || $id('costoKwhExt')) return;
  const row = document.createElement('div');
  row.id = 'costoKwhExt';
  row.style = 'display:grid;grid-template-columns:1fr 1fr;gap:8px;grid-column:span 2;margin-top:8px';
  row.innerHTML = '<div>' +
      '<label>Consumo eléctrico (kWh/mes)</label>' +
      '<input id="kwhMensual" type="number" value="' + (N(getState()?.config?.kwhMensual) || 973) + '" step="1" min="0" oninput="window.tubcorGuardarKwh()"/>' +
    '</div>' +
    '<div>' +
      '<label>Energía ($/kWh)</label>' +
      '<input id="costoKwh" type="number" value="' + (N(getState()?.config?.costoKwh) || 536) + '" step="1" min="0" oninput="window.tubcorGuardarKwh()"/>' +
    '</div>';
  costoDiv.appendChild(row);
}

window.tubcorGuardarKwh = function(){
  const st = getState(); if (!st) return;
  st.config = st.config || {};
  st.config.costoKwh = N($id('costoKwh')?.value);
  st.config.kwhMensual = N($id('kwhMensual')?.value);
  saveState(['config']);
  try { recalcular(); } catch(_){}
};

function cargarKwhGuardado(){
  const st = getState(); if (!st) return;
  const tocados = (typeof window.__tubcorCamposTocados !== 'undefined') ? window.__tubcorCamposTocados : new Set();
  if (tocados.has('costoKwh')) return;
  if (tocados.has('kwhMensual')) return;
  const v = N(st.config?.costoKwh) || 536;
  if ($id('costoKwh') && $id('costoKwh').value !== String(v)) $id('costoKwh').value = v;
  const k = N(st.config?.kwhMensual) || 973;
  if ($id('kwhMensual') && $id('kwhMensual').value !== String(k)) $id('kwhMensual').value = k;
}

/* ============ AYUDA MEMORIA ============ */
function inyectarAyuda(){
  const ing = $id('tab-ingenieria');
  if (!ing || $id('ayudaMemoriaExt')) return;

  const items = [
    ['Adhesivo ($/kg pasta)', 'Precio del tambor tal como sale del envase (pasta húmeda, 41% sólidos). La app convierte a seco automáticamente con el campo Sólidos.'],
    ['Solidos (%)', 'Dato de ficha técnica Romial: 41%. Fracción del peso de la pasta que queda en el tubo después del secado.'],
    ['% adhesivo seco / papel', 'Adhesivo seco que queda vs peso del papel interno. Valor inicial: 15%. Se recalibra con los pesajes del Calibrador.'],
    ['Adhesivo tapa ($/kg)', 'Precio del adhesivo usado solo en la faja exterior (tapa). Romial recomienda vinílico o dextrina.'],
    ['% adhesivo tapa seco / papel tapa', 'Aplicado solo a la tapa exterior. Valor inicial: 8%. Se calibra con pesajes reales.'],
    ['Consumo eléctrico (kWh/mes)', 'Promedio de tus facturas EPEC. Sumá los kWh de las últimas 3 facturas y dividí por la cantidad de meses.'],
    ['Energía ($/kWh)', 'Cálculo: (Total factura − Cargo fijo) ÷ kWh consumidos. Ejemplo EPEC: ($540.497 - $5.028) / 1.038 kWh = $516/kWh.'],
    ['EPEC (Luz) - en Gastos Fijos', 'Cargo fijo de la factura EPEC, mensualizado. Si la factura es bimestral: cargo fijo / 2.'],
    ['Produccion mensual (kg de tubo)', 'Cuántos kg de tubo terminado producís por mes. Se usa para prorratear los gastos fijos.'],
    ['Precios de insumos', 'Se guardan con el botón Guardar / actualizar en cada panel. Podés ver el historial de meses anteriores.'],
    ['Flete ($/kg transportado)', 'Costo del transporte de la materia prima, repartido por kg. Cálculo: total del viaje ÷ kg transportados. Si el proveedor entrega sin cargo, poner 0.'],
    ['Faja principal, relleno, tapa', 'Ancho (mm) y gramaje (g/m²) según cómo venga el rollo del proveedor. Ej: 70 mm / 175 g/m².'],
    ['Coeficiente vs margen', 'El coeficiente ($/kg) es lo que cobras. El margen (%) es lo que ganas sobre el costo. Si sube el carton, el costo sube y el margen baja solo. Vos decidis si subis el coeficiente o aceptas menos margen. Usa el coeficiente como principal y mira el margen como alarma.'],
    ['Cuando actualizar precios por inflacion', 'Una vez por mes: 1) Actualiza precios de insumos con Guardar/actualizar. 2) Anda a Ingenieria y carga un tubo tipo de cada segmento. 3) Mira el margen. 4) Si bajo mas de 5 puntos, subi el coeficiente. 5) Guarda.'],
    ['Tipo de tubo por espesor', 'Liviano: hasta 1,5 mm (papel higienico, 2-3 capas). Semipesado: 1,5 a 4 mm (embalaje, autoadhesivos, 5-8 capas). Pesado: mas de 4 mm (industrial grueso, 9+ capas). El factor de proceso cambia segun el tipo: 0,822 para liviano, 1,000 para semipesado y pesado.'],
    ['Mercado / ventaja logistica', 'Cautivo: Cordoba, interior, Jujuy. BsAs le sale 2-3 veces mas caro por flete, no tiene alternativa real. Semi-cautivo: Santa Fe, Rosario, Entre Rios. BsAs le sale ~27% mas caro. Competitivo: Buenos Aires, otras provincias. Sin ventaja, compite de igual a igual.'],
    ['Adicional por corte CNC', 'Los tubos menores a 750 mm requieren corte adicional en CNC. La app suma un adicional por tubo, editable, que se guarda por combinacion Tipo x Mercado. Default: $80 cautivo, $60 semi-cautivo, $30 competitivo.'],
    ['Por que el adicional CNC por segmento', 'El CNC tiene costo real (operario, energia, desgaste). En mercado cautivo podes cobrarlo completo. En competitivo apenas cubris el costo. Por eso cada combinacion tiene su propio valor.']
  ];

  const div = document.createElement('div');
  div.className = 'card mt-3';
  div.id = 'ayudaMemoriaExt';

  let bloquesHtml = '';
  items.forEach(([titulo, texto]) => {
    bloquesHtml += '<div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px">' +
      '<div style="font-weight:800;color:#0f172a;margin-bottom:4px">' + esc(titulo) + '</div>' +
      '<div style="color:#475569">' + esc(texto) + '</div>' +
    '</div>';
  });

  div.innerHTML = '<button type="button" onclick="window.tubcorToggleAyuda()" style="background:transparent;border:0;padding:0;cursor:pointer;width:100%;display:flex;align-items:center;justify-content:space-between">' +
      '<div style="font-size:12px;font-weight:800;color:#0f172a;text-transform:uppercase;letter-spacing:.4px">Ayuda memoria — cómo calcular cada campo</div>' +
      '<span id="ayudaChevronExt" style="color:#64748b;font-weight:800;font-size:18px">+</span>' +
    '</button>' +
    '<div id="ayudaContenidoExt" style="display:none;margin-top:12px;padding-top:12px;border-top:1px solid #e2e8f0">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:11.5px;line-height:1.55">' + bloquesHtml + '</div>' +
    '</div>';

  ing.appendChild(div);
}

window.tubcorToggleAyuda = function(){
  const c = $id('ayudaContenidoExt');
  const ch = $id('ayudaChevronExt');
  if (!c) return;
  const abierto = c.style.display === 'block';
  c.style.display = abierto ? 'none' : 'block';
  if (ch) ch.textContent = abierto ? '+' : '-';
};

/* ============ GASTOS FIJOS POR MES ============ */
const CAMPOS_GF = ['gfAlq','gfExp','gfCon','gfSue','gfArca','gfRen','gfMun','gfPre','gfEpec','gfPro'];

function leerGFUI(){
  const out = {};
  CAMPOS_GF.forEach(id => { const el = $id(id); if (el) out[id] = N(el.value); });
  const p = $id('prodMensual'); if (p) out.prodMensual = N(p.value);
  return out;
}
function escribirGFUI(datos){
  if (!datos) return;
  CAMPOS_GF.forEach(id => { const el = $id(id); if (el) el.value = datos[id] || 0; });
  const p = $id('prodMensual'); if (p && datos.prodMensual != null) p.value = datos.prodMensual;
}
function totalGFUI(){
  return CAMPOS_GF.reduce((s,id)=>{ const el = $id(id); return s + (el ? N(el.value) : 0); }, 0);
}

function inyectarPanelGF(){
  const anchor = $id('anchor-gf');
  if (!anchor) return;
  if ($id('panelGFExt')) $id('panelGFExt').remove();

  const div = document.createElement('div');
  div.id = 'panelGFExt';
  div.style = 'margin-top:16px;padding-top:12px;border-top:2px solid #16a34a';

  div.innerHTML = '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px">' +
      '<div class="kpi"><div class="k-label">Mes seleccionado</div><div class="k-value text-[13px]" id="gfMesActualExt">$0</div></div>' +
      '<div class="kpi"><div class="k-label">Promedio año</div><div class="k-value text-[13px]" id="gfPromAnioExt">$0</div></div>' +
      '<div class="kpi"><div class="k-label">Total año</div><div class="k-value text-[13px]" id="gfTotalAnioExt">$0</div></div>' +
    '</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:8px">' +
      '<div><label>Mes</label><input id="gfMesExt" type="month"/></div>' +
      '<div style="display:flex;align-items:flex-end"><button class="btn btn-secondary" style="width:100%" type="button" onclick="window.tubcorCargarMesGF()">Cargar mes</button></div>' +
      '<div style="display:flex;align-items:flex-end"><button class="btn btn-primary" style="width:100%" type="button" onclick="window.tubcorGuardarMesGF()">Guardar / actualizar</button></div>' +
    '</div>' +
    '<div id="gfEstadoExt" style="font-size:10px;color:#64748b;text-align:center;min-height:14px"></div>' +
    '<details style="margin-top:12px" id="gfHistDetails">' +
      '<summary style="cursor:pointer;font-size:11px;font-weight:800;color:#334155;text-transform:uppercase;text-align:center;padding:6px 0;list-style:none">Ver historial de gastos fijos guardados</summary>' +
      '<div style="max-height:220px;overflow:auto;margin-top:8px"><table>' +
        '<thead><tr><th>Mes</th><th class="num">Total</th><th style="width:140px">Acciones</th></tr></thead>' +
        '<tbody id="gfHistExt"></tbody>' +
      '</table></div>' +
    '</details>';

  anchor.appendChild(div);

  const selMes = $id('gfMesExt');
  if (selMes && !selMes.value) selMes.value = mesActualKey();

  renderHistGF();
  renderKPIsGF();
}

window.tubcorGuardarMesGF = async function(){
  const st = getState(); if (!st) return;
  const mes = $id('gfMesExt')?.value || mesActualKey();
  st.config = st.config || {};
  st.config.gastosFijosHistorial = st.config.gastosFijosHistorial || {};
  const existente = st.config.gastosFijosHistorial[mes];
  if (existente && !confirm('Ya hay gastos guardados para ' + mes + '. Sobrescribir?')) return;
  const datos = leerGFUI();
  datos.total = totalGFUI();
  datos.guardado = new Date().toISOString();
  st.config.gastosFijosHistorial[mes] = datos;
  await saveState(['config']);
  renderHistGF(); renderKPIsGF(); renderEvolucion();
  toastMsg('Gastos fijos de ' + mes + ' guardados', 'ok');
};

window.tubcorCargarMesGF = function(){
  try { window.__tubcorResetCamposTocados && window.__tubcorResetCamposTocados(); } catch(_){} /* al cargar GF */
  const st = getState(); if (!st) return;
  const sel = $id('gfMesExt');
  const mes = sel?.value;
  if (!mes) return;
  const hist = st.config?.gastosFijosHistorial || {};
  const datos = hist[mes];
  if (datos){
    escribirGFUI(datos);
    const el = $id('gfEstadoExt');
    if (el){ el.textContent = 'Datos cargados desde el historial'; el.style.color = '#15803d'; }
  } else {
    const el = $id('gfEstadoExt');
    if (el){ el.textContent = 'Sin datos para este mes'; el.style.color = '#64748b'; }
  }
  try { recalcular(); } catch(_){}
  renderKPIsGF();
  renderHistGF();
};

window.tubcorEliminarMesGF = async function(mes){
  if (!confirm('Eliminar los gastos fijos guardados de ' + mes + '?')) return;
  const st = getState(); if (!st) return;
  if (st.config?.gastosFijosHistorial) delete st.config.gastosFijosHistorial[mes];
  await saveState(['config']);
  renderHistGF(); renderKPIsGF(); renderEvolucion();
  toastMsg('Mes eliminado', 'ok');
};

function renderHistGF(){
  const tb = $id('gfHistExt'); if (!tb) return;
  const st = getState(); if (!st) return;
  const hist = st.config?.gastosFijosHistorial || {};
  const meses = Object.keys(hist).sort().reverse();
  if (!meses.length){
    tb.innerHTML = '<tr><td colspan="3" class="empty">Todavía no hay meses guardados.</td></tr>';
    return;
  }
  tb.innerHTML = meses.map(mes => '<tr>' +
    '<td><b>' + esc(mes) + '</b></td>' +
    '<td class="num">' + money(hist[mes].total || 0) + '</td>' +
    '<td>' +
      '<button class="btn btn-secondary btn-sm" type="button" onclick="$id(\'gfMesExt\').value=\'' + mes + '\';window.tubcorCargarMesGF()">Cargar</button> ' +
      '<button class="btn btn-danger btn-sm" type="button" onclick="window.tubcorEliminarMesGF(\'' + mes + '\')">X</button>' +
    '</td>' +
  '</tr>').join('');
}

function renderKPIsGF(){
  const st = getState(); if (!st) return;
  const anio = new Date().getFullYear();
  const hist = st.config?.gastosFijosHistorial || {};
  const meses = Object.keys(hist).filter(m => m.startsWith(anio + '-'));
  const totalAnio = meses.reduce((s,m) => s + (hist[m].total || 0), 0);
  const promedio = meses.length ? totalAnio / meses.length : 0;
  const mes = $id('gfMesExt')?.value || mesActualKey();
  const totalMes = (hist[mes] && hist[mes].total) || totalGFUI();
  if ($id('gfMesActualExt')) $id('gfMesActualExt').textContent = money(totalMes);
  if ($id('gfPromAnioExt')) $id('gfPromAnioExt').textContent = money(promedio);
  if ($id('gfTotalAnioExt')) $id('gfTotalAnioExt').textContent = money(totalAnio);
}

function cargarMesActualAuto(){
  const st = getState(); if (!st || !$id('gfMesExt')) return;
  const mes = mesActualKey();
  if (!$id('gfMesExt').value) $id('gfMesExt').value = mes;
  const hist = st.config?.gastosFijosHistorial || {};
  if (hist[mes]){
    const todosCero = CAMPOS_GF.every(id => { const el = $id(id); return !el || N(el.value) === 0; });
    if (todosCero){
      escribirGFUI(hist[mes]);
      const el = $id('gfEstadoExt');
      if (el){ el.textContent = 'Gastos cargados del historial para ' + mes; el.style.color = '#15803d'; }
      try { recalcular(); } catch(_){}
    }
  }
  renderHistGF();
  renderKPIsGF();
}

/* ============ PRECIOS DE INSUMOS POR MES ============ */
const CAMPOS_PRECIOS = ['precioCP','precioCR','precioCT','precioFlete','precioAdh','precioAdhTapa','solidosAdh','pctAdhSeco','pctAdhTapa','ingDesperdicio','kwhMensual','costoKwh'];

function leerPreciosUI(){
  const out = {};
  CAMPOS_PRECIOS.forEach(id => { const el = $id(id); if (el) out[id] = N(el.value); });
  return out;
}
function escribirPreciosUI(datos){
  if (!datos) return;
  CAMPOS_PRECIOS.forEach(id => { const el = $id(id); if (el && datos[id] != null) el.value = datos[id]; });
}

window.tubcorGuardarPrecios = async function(){
  const st = getState(); if (!st) return;
  const datos = leerPreciosUI();
  if (N(datos.precioCP) === 0 && N(datos.precioCR) === 0 && N(datos.precioCT) === 0 && !window.__tubcorForzarGuardadoPrecios){
    console.log('[TUBCOR] Precios en 0, no se guarda.');
    return;
  }
  const mes = mesActualKey();
  st.config = st.config || {};
  st.config.preciosHistorial = st.config.preciosHistorial || {};
  datos.guardado = new Date().toISOString();
  st.config.preciosHistorial[mes] = datos;
  st.config.preciosActuales = datos;
  await saveState(['config']);
  renderHistPrecios();
  renderEstadoPrecios();
  renderKPIsPrecios();
  if (window.__tubcorForzarGuardadoPrecios){
    toastMsg('Precios guardados', 'ok');
    window.__tubcorForzarGuardadoPrecios = false;
  }
};

function renderEstadoPrecios(){
  const st = getState(); if (!st) return;
  try { renderKPIsPrecios(); } catch(_){}
  const el = $id('preciosEstadoExt'); if (!el) return;
  const actuales = st.config?.preciosActuales;
  if (!actuales || !actuales.guardado){
    el.textContent = 'Sin guardar. Cargá los precios y apretá Guardar.';
    el.style.color = '#64748b';
    return;
  }
  const fecha = new Date(actuales.guardado);
  el.textContent = 'Última actualización: ' + fecha.toLocaleDateString('es-AR') + ' ' + fecha.toLocaleTimeString('es-AR', {hour:'2-digit', minute:'2-digit'});
  el.style.color = '#15803d';
}

function renderHistPrecios(){
  const tb = $id('preciosHistExt'); if (!tb) return;
  const st = getState(); if (!st) return;
  const hist = st.config?.preciosHistorial || {};
  const meses = Object.keys(hist).sort().reverse();
  if (!meses.length){
    tb.innerHTML = '<tr><td colspan="3" class="empty">Todavía no hay precios guardados.</td></tr>';
    return;
  }
  tb.innerHTML = meses.map(mes => {
    const d = hist[mes];
    const resumen = 'CP:$' + N(d.precioCP) + ' CR:$' + N(d.precioCR) + ' CT:$' + N(d.precioCT) + ' MD:$' + N(d.precioAdh);
    return '<tr>' +
      '<td><b>' + esc(mes) + '</b></td>' +
      '<td style="font-size:10px;color:#64748b">' + esc(resumen) + '</td>' +
      '<td>' +
        '<button class="btn btn-secondary btn-sm" type="button" onclick="window.tubcorCargarMesPreciosUI2(\'' + mes + '\')">Cargar</button> ' +
        '<button class="btn btn-danger btn-sm" type="button" onclick="window.tubcorEliminarMesPrecios(\'' + mes + '\')">X</button>' +
      '</td>' +
    '</tr>';
  }).join('');
}

window.tubcorCargarMesPreciosUI = function(){
  try { window.__tubcorResetCamposTocados && window.__tubcorResetCamposTocados(); } catch(_){} /* al cargar precios */
  const st = getState(); if (!st) return;
  const sel = $id('preciosMesExt');
  if (!sel) return;
  const mes = sel.value;
  if (!mes){
    const hist = st.config?.preciosHistorial || {};
    const meses = Object.keys(hist).sort().reverse();
    if (meses.length) {
      sel.value = meses[0];
      return window.tubcorCargarMesPreciosUI();
    }
    return;
  }
  const hist = st.config?.preciosHistorial || {};
  const datos = hist[mes];
  if (datos){
    escribirPreciosUI(datos);
    try { recalcular(); } catch(_){}
    const el = $id('preciosEstadoExt');
    if (el){ el.textContent = 'Precios de ' + mes + ' cargados'; el.style.color = '#15803d'; }
    toastMsg('Precios de ' + mes + ' cargados', 'ok');
  } else {
    const el = $id('preciosEstadoExt');
    if (el){ el.textContent = 'Sin datos para ' + mes; el.style.color = '#64748b'; }
  }
  renderKPIsPrecios();
};

window.tubcorCargarMesPreciosUI2 = function(mes){
  const sel = $id('preciosMesExt');
  if (sel) sel.value = mes;
  window.tubcorCargarMesPreciosUI();
};

window.tubcorEliminarMesPrecios = async function(mes){
  if (!confirm('Eliminar los precios guardados de ' + mes + '?')) return;
  const st = getState(); if (!st) return;
  if (st.config?.preciosHistorial) delete st.config.preciosHistorial[mes];
  await saveState(['config']);
  renderHistPrecios();
  toastMsg('Mes eliminado', 'ok');
};

function totalPreciosDato(d){
  if (!d) return 0;
  return N(d.precioCP) + N(d.precioCR) + N(d.precioCT) + N(d.precioFlete) + N(d.precioAdh) + N(d.precioAdhTapa);
}

function renderKPIsPrecios(){
  const st = getState(); if (!st) return;
  const hist = st.config?.preciosHistorial || {};
  const anio = new Date().getFullYear();
  const sel = $id('preciosMesExt');
  const mesSel = sel?.value || mesActualKey();
  const datoMes = hist[mesSel] || {};
  const meses = Object.keys(hist).filter(m => m.startsWith(anio + '-'));

  // Promedio cartón del mes seleccionado (promedio de los 3 cartones)
  const cps = [N(datoMes.precioCP), N(datoMes.precioCR), N(datoMes.precioCT)].filter(v => v > 0);
  const cartMes = cps.length ? cps.reduce((s,v) => s+v, 0) / cps.length : 0;

  // Promedio anual de cada insumo
  const promAnual = (campo) => {
    const vals = meses.map(m => N(hist[m] && hist[m][campo])).filter(v => v > 0);
    return vals.length ? vals.reduce((s,v) => s+v, 0) / vals.length : 0;
  };

  const promCP = promAnual('precioCP');
  const promCR = promAnual('precioCR');
  const promCT = promAnual('precioCT');
  const promAdh = promAnual('precioAdh');

  const fmt = (v) => v > 0 ? '$' + Math.round(v).toLocaleString('es-AR') : '$0';
  if ($id('preciosKPIPromCartMes')) $id('preciosKPIPromCartMes').textContent = fmt(cartMes);
  if ($id('preciosKPIPromAnualCP')) $id('preciosKPIPromAnualCP').textContent = fmt(promCP);
  if ($id('preciosKPIPromAnualCR')) $id('preciosKPIPromAnualCR').textContent = fmt(promCR);
  if ($id('preciosKPIPromAnualCT')) $id('preciosKPIPromAnualCT').textContent = fmt(promCT);
  if ($id('preciosKPIPromAnualAdh')) $id('preciosKPIPromAnualAdh').textContent = fmt(promAdh);
}

function inyectarPanelPrecios(){
  const anchor = $id('anchor-precios');
  if (!anchor) return;
  if ($id('panelPreciosExt')) $id('panelPreciosExt').remove();

  const div = document.createElement('div');
  div.id = 'panelPreciosExt';
  div.style = 'margin-top:16px;padding-top:12px;border-top:2px solid #16a34a';

  div.innerHTML = '<div style="font-size:11px;font-weight:800;color:#334155;text-transform:uppercase;text-align:center;margin-bottom:8px">Precios de insumos guardados</div>' +
    '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:10px">' +
      '<div class="kpi"><div class="k-label" style="font-size:9px">Prom. cartón (mes)</div><div class="k-value text-[12px]" id="preciosKPIPromCartMes">$0</div></div>' +
      '<div class="kpi"><div class="k-label" style="font-size:9px">Prom. anual C. principal</div><div class="k-value text-[12px]" id="preciosKPIPromAnualCP">$0</div></div>' +
      '<div class="kpi"><div class="k-label" style="font-size:9px">Prom. anual C. relleno</div><div class="k-value text-[12px]" id="preciosKPIPromAnualCR">$0</div></div>' +
      '<div class="kpi"><div class="k-label" style="font-size:9px">Prom. anual C. tapa</div><div class="k-value text-[12px]" id="preciosKPIPromAnualCT">$0</div></div>' +
      '<div class="kpi"><div class="k-label" style="font-size:9px">Prom. anual adhesivo</div><div class="k-value text-[12px]" id="preciosKPIPromAnualAdh">$0</div></div>' +
    '</div>' +
    '<div id="preciosEstadoExt" style="font-size:10px;color:#64748b;text-align:center;margin-bottom:8px"></div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:8px">' +
      '<div><label>Mes</label><input id="preciosMesExt" type="month"/></div>' +
      '<div style="display:flex;align-items:flex-end"><button class="btn btn-secondary" style="width:100%" type="button" onclick="window.tubcorCargarMesPreciosUI()">Cargar mes</button></div>' +
      '<div style="display:flex;align-items:flex-end"><button class="btn btn-primary" style="width:100%" type="button" onclick="window.__tubcorForzarGuardadoPrecios=true;window.tubcorGuardarPrecios()">Guardar / actualizar</button></div>' +
    '</div>' +
    '<details style="margin-top:12px" id="preciosHistDetails">' +
      '<summary style="cursor:pointer;font-size:11px;font-weight:800;color:#334155;text-transform:uppercase;text-align:center;padding:6px 0;list-style:none">Ver historial de precios guardados</summary>' +
      '<div style="max-height:220px;overflow:auto;margin-top:8px">' +
        '<table><thead><tr><th>Mes</th><th>Resumen</th><th style="width:140px">Acciones</th></tr></thead><tbody id="preciosHistExt"></tbody></table>' +
      '</div>' +
    '</details>';

  anchor.appendChild(div);

  const selMes = $id('preciosMesExt');
  if (selMes && !selMes.value) selMes.value = mesActualKey();

  renderHistPrecios();
  renderEstadoPrecios();
  renderKPIsPrecios();
}

function cargarPreciosGuardados(){
  const st = getState(); if (!st) return;
  const selMes = $id('preciosMesExt');
  if (selMes && !selMes.value) selMes.value = mesActualKey();
  const actuales = st.config?.preciosActuales;
  if (actuales){
    CAMPOS_PRECIOS.forEach(id => {
      const el = $id(id);
      if (!el) return;
      const guardado = N(actuales[id]);
      const inputActual = N(el.value);
      if (guardado > 0 && inputActual === 0){
        el.value = guardado;
      }
    });
    try { recalcular(); } catch(_){}
  }
  renderHistPrecios();
  renderEstadoPrecios();
  renderKPIsPrecios();
}

/* ============ EVOLUCION PE REAL ============ */
function inyectarEvolucion(){
  const prod = $id('tab-produccion');
  if (!prod || $id('evolucionPEExt')) return;
  const div = document.createElement('div');
  div.className = 'card mt-3';
  div.id = 'evolucionPEExt';
  div.innerHTML = '<div style="font-size:12px;font-weight:800;color:#0f172a;text-transform:uppercase;letter-spacing:.4px;text-align:center;margin-bottom:12px">Evolución hacia el punto de equilibrio — datos reales</div>' +
    '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px">' +
      '<div class="kpi"><div class="k-label">kg producidos (año)</div><div class="k-value text-[14px]" id="evKgAnioExt">0</div></div>' +
      '<div class="kpi"><div class="k-label">Gastos fijos (año)</div><div class="k-value text-[14px]" id="evGfAnioExt">$0</div></div>' +
      '<div class="kpi"><div class="k-label">PE requerido (año)</div><div class="k-value text-[14px]" id="evPeAnioExt">0 kg</div></div>' +
      '<div class="kpi"><div class="k-label">Avance del año</div><div class="k-value text-[14px]" id="evAvanceExt">0 %</div></div>' +
    '</div>' +
    '<div style="max-height:400px;overflow:auto"><table>' +
      '<thead><tr><th>Mes</th><th class="num">kg producidos</th><th class="num">Gastos fijos</th><th class="num">PE kg del mes</th><th class="num">Avance</th><th>Estado</th></tr></thead>' +
      '<tbody id="evTablaExt"></tbody>' +
    '</table></div>';
  prod.appendChild(div);
  renderEvolucion();
}

function renderEvolucion(){
  const tb = $id('evTablaExt'); if (!tb) return;
  const st = getState(); if (!st) return;
  const anio = new Date().getFullYear();
  const nombres = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  const r = st.resultados || {};
  let costoVarKg = (r.pesoLoteKg && r.costoVariableTotal) ? (r.costoVariableTotal / r.pesoLoteKg) : 0;
  let precioVentaKg = (r.pesoLoteKg && r.precioTotalSinIva) ? (r.precioTotalSinIva / r.pesoLoteKg) : 0;
  let contribKg = Math.max(0, precioVentaKg - costoVarKg);
  if (!(contribKg > 0)) {
    let pesoPres = 0, precioPres = 0, costoVarPres = 0;
    const anioStr = String(anio);
    const activos = (st.presupuestos || []).filter(function(p){ return !p.esStock && !p.archivado; });
    const delAnio = activos.filter(function(p){ return (p.fecha || '').slice(0,4) === anioStr; });
    const fuente = delAnio.length ? delAnio : activos;
    fuente.forEach(function(p){
      (p.items || []).forEach(function(it){
        const peso = N(it.pesoLoteKg) || 0;
        if (peso > 0) {
          pesoPres += peso;
          const cant = N(it.cantidad) || 0;
          precioPres += (N(it.precioVentaTotal) || (N(it.precioVentaUnitario) || 0) * cant);
          costoVarPres += (N(it.costoVariableTotal) || (N(it.costoVariableUnit) || 0) * cant);
        }
      });
    });
    if (pesoPres > 0) {
      precioVentaKg = precioPres / pesoPres;
      costoVarKg = costoVarPres / pesoPres;
      contribKg = Math.max(0, precioVentaKg - costoVarKg);
    }
  }
  const gfHist = st.config?.gastosFijosHistorial || {};
  const gfActualUI = totalGFUI();
  let kgTotalAnio = 0, gfTotalAnio = 0;
  const filas = [];
  const mesActual = new Date().getMonth() + 1;
  for (let m = 1; m <= 12; m++){
    const mesKey = anio + '-' + String(m).padStart(2,'0');
    const prodMes = (st.produccion || []).filter(p => (p.fecha || '').slice(0,7) === mesKey);
    let kgMes = 0;
    prodMes.forEach(p => { const __pp = Number(p.pesoPromedio) || 0; if (__pp > 0) { kgMes += (Number(p.cantidad) || 0) * __pp / 1000; } else { (p.items || []).forEach(it => { kgMes += (it.papelKg || 0) + (it.adhSecoKg || 0); }); } });
    let gfMes = 0;
    if (gfHist[mesKey]) gfMes = gfHist[mesKey].total || 0;
    else if (m === mesActual) gfMes = gfActualUI;
    const peKg = contribKg > 0 ? (gfMes / contribKg) : 0;
    const avance = peKg > 0 ? (kgMes / peKg) * 100 : 0;
    let estado = '-', color = '#94a3b8';
    if (kgMes > 0 && gfMes > 0){
      if (avance >= 100){ estado = 'Superado'; color = '#15803d'; }
      else if (avance >= 70){ estado = 'Cerca'; color = '#0369a1'; }
      else if (avance >= 40){ estado = 'Medio'; color = '#d97706'; }
      else { estado = 'Lejos'; color = '#b91c1c'; }
    }
    const visible = kgMes > 0 || gfHist[mesKey] || m === mesActual;
    if (visible) filas.push({ nombre: nombres[m-1], kgMes, gfMes, peKg, avance, estado, color });
    if (kgMes > 0 || gfHist[mesKey]){ kgTotalAnio += kgMes; gfTotalAnio += gfMes; }
  }
  tb.innerHTML = filas.length ? filas.map(f => '<tr>' +
    '<td><b>' + f.nombre + '</b></td>' +
    '<td class="num">' + (f.kgMes > 0 ? f.kgMes.toFixed(1) : '-') + '</td>' +
    '<td class="num">' + (f.gfMes > 0 ? money(f.gfMes) : '-') + '</td>' +
    '<td class="num">' + (f.peKg > 0 ? f.peKg.toFixed(1) : '-') + '</td>' +
    '<td class="num" style="font-weight:700">' + (f.avance > 0 ? f.avance.toFixed(1)+' %' : '-') + '</td>' +
    '<td style="color:' + f.color + ';font-weight:700">' + f.estado + '</td>' +
  '</tr>').join('') : '<tr><td colspan="6" class="empty">Sin datos para este año.</td></tr>';
  const peAnio = contribKg > 0 ? (gfTotalAnio / contribKg) : 0;
  const avanceAnio = peAnio > 0 ? (kgTotalAnio / peAnio) * 100 : 0;
  if ($id('evKgAnioExt')) $id('evKgAnioExt').textContent = kgTotalAnio.toFixed(1) + ' kg';
  if ($id('evGfAnioExt')) $id('evGfAnioExt').textContent = money(gfTotalAnio);
  if ($id('evPeAnioExt')) $id('evPeAnioExt').textContent = peAnio > 0 ? peAnio.toFixed(1) + ' kg' : '-';
  if ($id('evAvanceExt')){
    const el = $id('evAvanceExt');
    el.textContent = avanceAnio.toFixed(1) + ' %';
    el.style.color = avanceAnio >= 100 ? '#15803d' : avanceAnio >= 70 ? '#0369a1' : avanceAnio >= 40 ? '#d97706' : '#b91c1c';
  }
}

/* ============ BOOT ============ */
async function boot(){
  for (let i = 0; i < 100; i++){
    if ($id('tab-ingenieria') && getState()) break;
    await new Promise(r => setTimeout(r, 150));
  }

  inyectarKwh();
  inyectarAyuda();
  inyectarPanelPrecios();
  inyectarPanelGF();
  inyectarEvolucion();

  /* auto-carga desactivada */

  const orig = window.switchTab;
  if (typeof orig === 'function' && !orig.__extHooked){
    const wrapped = function(name){
      const r = orig.apply(this, arguments);
      setTimeout(() => {
        inyectarKwh();
        inyectarAyuda();
        inyectarPanelPrecios();
        inyectarPanelGF();
        inyectarEvolucion();
        /* auto-carga desactivada */
        if (name === 'produccion') renderEvolucion();
      }, 200);
      return r;
    };
    wrapped.__extHooked = true;
    window.switchTab = wrapped;
  }

  /* refresh historial periodic */
  setInterval(() => {
    try { renderHistGF(); } catch(_){}
    try { renderHistPrecios(); } catch(_){}
  }, 5000);

  setInterval(() => {
    inyectarKwh();
    inyectarAyuda();
    if (!$id('panelPreciosExt')) inyectarPanelPrecios();
    if (!$id('panelGFExt')) inyectarPanelGF();
    inyectarEvolucion();
    renderEvolucion();
  }, 3000);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}


/* Chequeo de 500ms desactivado */

/* ==== NOTAS PRIVADAS ==== */
(function(){
  function getNotas(id){
    const st = (typeof getState === 'function') ? getState() : null;
    if (!st) return '';
    // 1. Buscar en el presupuesto (auto-generadas)
    const pres = (st.presupuestos || []).find(p => p.id === id);
    if (pres && pres.notasPrivadas && pres.notasPrivadas.trim()) return pres.notasPrivadas;
    // 2. Buscar en config (editadas manualmente)
    st.config = st.config || {};
    st.config.notasPrivadasPorPresupuesto = st.config.notasPrivadasPorPresupuesto || {};
    return st.config.notasPrivadasPorPresupuesto[id] || '';
  }

  function setNotas(id, texto){
    const st = (typeof getState === 'function') ? getState() : null;
    if (!st) return;
    // 1. Guardar en el presupuesto (sobreescribe la auto-generada)
    const pres = (st.presupuestos || []).find(p => p.id === id);
    if (pres) {
      pres.notasPrivadas = texto;
      if (typeof saveState === 'function') saveState(['presupuestos']);
    } else {
      // 2. Si no se encuentra, guardar en config
      st.config = st.config || {};
      st.config.notasPrivadasPorPresupuesto = st.config.notasPrivadasPorPresupuesto || {};
      st.config.notasPrivadasPorPresupuesto[id] = texto;
      if (typeof saveState === 'function') saveState(['config']);
    }
  }

  function inyectarPanel(){
    const prev = document.getElementById('presPreview');
    const paper = document.getElementById('presPaper');
    if (!prev || !paper) return;

    // Si el panel ya esta, solo actualizar
    let panel = document.getElementById('notasPrivadasPanelExt');
    const st = (typeof getState === 'function') ? getState() : null;
    if (!st) return;

    const idActual = st.config && st.config.ultimoPresupuestoId;
    if (!idActual) {
      if (panel) panel.remove();
      return;
    }

    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'notasPrivadasPanelExt';
      panel.style = 'margin-top:12px;padding:12px;background:#fef3c7;border-left:4px solid #f59e0b;border-radius:6px';
      paper.parentNode.insertBefore(panel, paper.nextSibling);
    }

    const notas = getNotas(idActual);
    const texto = notas && notas.trim() ? notas : '(sin notas)';

    panel.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">' +
        '<div style="font-size:11px;font-weight:800;color:#92400e;text-transform:uppercase;letter-spacing:.4px">\u{1F512} Notas privadas (solo vos, no salen en el PDF)</div>' +
        '<button class="btn btn-secondary btn-sm" type="button" id="notasPrivadasEditBtn">Editar</button>' +
      '</div>' +
      '<div style="font-size:12px;color:#78350f;white-space:pre-wrap;font-family:monospace">' + (typeof esc === 'function' ? esc(texto) : texto) + '</div>';

    const btn = document.getElementById('notasPrivadasEditBtn');
    if (btn && !btn.__hooked){
      btn.addEventListener('click', function(){
        const st2 = (typeof getState === 'function') ? getState() : null;
        if (!st2 || !st2.config.ultimoPresupuestoId) return;
        const id = st2.config.ultimoPresupuestoId;
        const actual = getNotas(id);
        const bg = document.createElement('div');
        bg.className = 'modal-bg';
        bg.style.zIndex = '6000';
        bg.innerHTML = '<div class="modal" style="max-width:620px">' +
          '<div style="font-size:14px;font-weight:800;color:#92400e;margin-bottom:6px">\u{1F512} Notas privadas</div>' +
          '<div style="font-size:11px;color:#78350f;margin-bottom:10px">Solo las ves vos en la app. No aparecen en el PDF ni en la OF.</div>' +
          '<textarea id="notasPrivadasExt" rows="8" style="width:100%;font-family:monospace;font-size:12px;padding:8px;border:1px solid #f59e0b;border-radius:6px">' + (typeof esc === 'function' ? esc(actual) : actual) + '</textarea>' +
          '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px">' +
            '<button class="btn btn-secondary" id="notasPrivadasCancel">Cancelar</button>' +
            '<button class="btn btn-primary" id="notasPrivadasSave">Guardar</button>' +
          '</div>' +
        '</div>';
        document.body.appendChild(bg);
        bg.querySelector('#notasPrivadasCancel').onclick = function(){ bg.remove(); };
        bg.querySelector('#notasPrivadasSave').onclick = function(){
          const t = bg.querySelector('#notasPrivadasExt').value;
          setNotas(id, t);
          bg.remove();
          if (typeof toastMsg === 'function') toastMsg('Notas guardadas', 'ok');
          setTimeout(inyectarPanel, 200);
        };
        setTimeout(function(){ bg.querySelector('#notasPrivadasExt').focus(); }, 50);
      });
      btn.__hooked = true;
    }
  }

  // Refresco periodico
  setInterval(function(){ try { inyectarPanel(); } catch(_){} }, 800);

  // Hook al switchTab
  if (typeof window.switchTab === 'function' && !window.switchTab.__notasHooked) {
    const orig = window.switchTab;
    const wrapped = function(name){
      const r = orig.apply(this, arguments);
      if (name === 'presupuestos') setTimeout(inyectarPanel, 300);
      return r;
    };
    wrapped.__notasHooked = true;
    window.switchTab = wrapped;
  }
})();
/* ==== /NOTAS PRIVADAS ==== */

})();
