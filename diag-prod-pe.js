const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, 'Public', 'index.html'), 'utf8');
const ext  = fs.readFileSync(path.join(__dirname, 'Public', 'tubcor-extension.js'), 'utf8');

function extraerFuncion(text, nombre){
  const idx = text.indexOf('function ' + nombre);
  const idxW = text.indexOf('window.' + nombre + ' =');
  const start = idx !== -1 ? idx : idxW;
  if (start === -1) { console.log('[NO ENCONTRADO] ' + nombre); return; }
  const i = text.indexOf('{', start);
  let d = 0, end = -1;
  for (let j = i; j < text.length; j++) {
    if (text[j] === '{') d++;
    else if (text[j] === '}') { d--; if (d === 0) { end = j; break; } }
  }
  if (end === -1) return;
  console.log(`\n===== ${nombre} =====`);
  console.log(text.slice(start, end + 1));
}

console.log('--- INDEX: PRODUCCIÓN ---');
extraerFuncion(html, 'registrarProduccion');
extraerFuncion(html, 'renderProduccion');
extraerFuncion(html, 'eliminarProduccion');

console.log('\n--- EXTENSION: EVOLUCIÓN PE ---');
extraerFuncion(ext, 'renderEvolucion');
extraerFuncion(ext, 'inyectarEvolucion');

// Buscar de dónde salen contribKg / precioVentaKg / costoVarKg
console.log('\n--- EXTENSIÓN: CONTEXTO CONTRIBKG ---');
let pos = ext.indexOf('contribKg');
while (pos !== -1) {
  console.log(ext.slice(Math.max(0, pos - 400), pos + 400));
  console.log('\n-------------------------------------------\n');
  pos = ext.indexOf('contribKg', pos + 1);
}