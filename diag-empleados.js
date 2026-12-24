const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'Public', 'index.html'), 'utf8');

// 1. HTML de la pestaña Empleados
const idxTab = src.indexOf('id="tab-empleados"');
if (idxTab !== -1) {
  const endTab = src.indexOf('</section>', idxTab);
  console.log('--- HTML TAB EMPLEADOS ---');
  console.log(src.slice(idxTab, endTab + 10));
} else {
  console.log('[NO ENCONTRADO] tab-empleados');
}

// 2. Funciones clave
function extraer(nombre){
  const idx = src.indexOf('function ' + nombre);
  const idxW = src.indexOf('window.' + nombre + ' =');
  const start = idx !== -1 ? idx : idxW;
  if (start === -1) { console.log('\n[NO ENCONTRADO] ' + nombre); return; }
  const i = src.indexOf('{', start);
  let d = 0, end = -1;
  for (let j = i; j < src.length; j++) {
    if (src[j] === '{') d++;
    else if (src[j] === '}') { d--; if (d === 0) { end = j; break; } }
  }
  if (end === -1) return;
  console.log('\n===== ' + nombre + ' =====');
  console.log(src.slice(start, end + 1));
}

['renderEmpleados','seleccionarEmpleado','guardarEmpleado','nuevoEmpleado',
 'guardarRecibo','eliminarRecibo','registrarPagoEmpleado','registrarTransferencia',
 'agregarHoraExtra','eliminarHoraExtra','cargarEmpleado','editarEmpleado'
].forEach(extraer);

// 3. Buscar textos de botones de la pestaña
['Guardar recibo','Registrar transferencia','Agregar hora extra','Editar empleado'].forEach(txt => {
  let pos = -1, c = 0;
  while ((pos = src.indexOf(txt, pos + 1)) !== -1 && c < 4) {
    c++;
    console.log(`\n--- "${txt}" #${c} (línea ${src.substring(0,pos).split('\n').length}) ---`);
    console.log(src.slice(Math.max(0, pos - 250), pos + 250));
  }
});