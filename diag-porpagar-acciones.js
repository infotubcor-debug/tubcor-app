const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'Public', 'index.html'), 'utf8');

// 1) HTML de finsub-pagar
const idx = src.indexOf('id="finsub-pagar"');
if (idx !== -1) {
  const next = src.indexOf('<div class="fin-sub"', idx + 20);
  console.log('--- HTML finsub-pagar ---');
  console.log(src.slice(idx - 40, next !== -1 ? next : idx + 5000).substring(0, 5000));
} else {
  console.log('[NO ENCONTRADO] finsub-pagar');
}

// 2) IDs dentro de finsub-pagar
if (idx !== -1) {
  const next = src.indexOf('<div class="fin-sub"', idx + 20);
  const block = src.slice(idx, next !== -1 ? next : idx + 5000);
  const re = /id=["']([^"']+)["']/g;
  let m; const ids = [];
  while ((m = re.exec(block))) ids.push(m[1]);
  console.log('\n--- IDs en finsub-pagar ---\n' + ids.join(', '));
}

// 3) Funciones relacionadas con pagar / obligaciones
function extraer(nombre){
  const p1 = src.indexOf('function ' + nombre + '(');
  const p2 = src.indexOf('window.' + nombre + ' =');
  const start = p1 !== -1 ? p1 : p2;
  if (start === -1){ console.log('\n[NO ENCONTRADO] ' + nombre); return; }
  const i = src.indexOf('{', start);
  let d = 0, end = -1;
  for (let j=i;j<src.length;j++){
    if (src[j]==='{') d++;
    else if (src[j]==='}'){ d--; if(d===0){ end=j; break; } }
  }
  if (end === -1) return;
  console.log('\n===== ' + nombre + ' =====');
  console.log(src.slice(start, end+1).substring(0, 2800));
}

['renderFinPagar','guardarObligacion','pagarObligacion','registrarPagoObligacion',
 'eliminarObligacion','editarObligacion','cerrarObligacion','nuevaObligacion'
].forEach(extraer);

// 4) Buscar STATE.obligaciones con contexto
console.log('\n--- OCURRENCIAS STATE.obligaciones ---');
let pos = -1, c = 0;
while ((pos = src.indexOf('STATE.obligaciones', pos + 1)) !== -1 && c < 12) {
  c++;
  console.log(`\n#${c} L${src.slice(0,pos).split('\n').length}:`);
  console.log(src.slice(Math.max(0,pos-200), pos+300).replace(/\n/g, ' '));
}