const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'Public', 'index.html'), 'utf8');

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

['guardarPagoEmpleado','renderHorasExtras','renderDashEmpleado','abrirCarpeta',
 'empleadoActual','llenarSelectRecibosParaPago','actualizarContadores'
].forEach(extraer);

// Buscar cómo se listan recibos y pagos (para poner botón editar)
console.log('\n--- OCURRENCIAS STATE.recibos ---');
let p = -1, c = 0;
while ((p = src.indexOf('STATE.recibos', p + 1)) !== -1 && c < 8) {
  c++;
  console.log(`\n#${c}:`, src.slice(Math.max(0, p - 200), p + 250).replace(/\n/g, ' '));
}

console.log('\n--- OCURRENCIAS STATE.pagosEmpleado ---');
p = -1; c = 0;
while ((p = src.indexOf('STATE.pagosEmpleado', p + 1)) !== -1 && c < 8) {
  c++;
  console.log(`\n#${c}:`, src.slice(Math.max(0, p - 200), p + 250).replace(/\n/g, ' '));
}