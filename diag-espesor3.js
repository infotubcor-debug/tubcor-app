const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'Public', 'index.html'), 'utf8');

function extraerFuncion(nombre){
  const patterns = ['function ' + nombre + '(', 'function ' + nombre + ' (', 'window.' + nombre + ' = function', 'window.' + nombre + ' = async function'];
  let start = -1;
  for (const p of patterns) {
    const i = src.indexOf(p);
    if (i !== -1 && (start === -1 || i < start)) start = i;
  }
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

['modeloFisico','guardarPesaje','cargarPesajeEnFormulario','eliminarPesaje','cargarTuboDesdeCatalogo','renderTablasEspesores'].forEach(extraerFuncion);

// HTML del formulario de pesaje, buscando calEspR, calPeso, botón guardar
let pos = src.indexOf('id="calEspR"');
if (pos !== -1) {
  console.log('\n--- Contexto calEspR ---');
  console.log(src.slice(Math.max(0, pos - 600), pos + 800));
} else {
  console.log('\n[NO ENCONTRADO] id="calEspR"');
}

// Buscar funciones que usen espesorReal o espesoresPorGramaje
['espesorReal','calibrarEspesor','calibrarEspesores','actualizarTablaEspesores'].forEach(function(needle){
  let p = -1, c = 0;
  while ((p = src.indexOf(needle, p + 1)) !== -1 && c < 6) {
    c++;
    console.log(`\n--- "${needle}" #${c} (línea ${src.slice(0,p).split('\n').length}) ---`);
    console.log(src.slice(Math.max(0, p - 250), p + 350));
  }
});

// Buscar el cuerpo completo de modeloFisico con conteo de llaves (por si tiene saltos raros)
const idxMF = src.indexOf('function modeloFisico');
if (idxMF !== -1) {
  const i = src.indexOf('{', idxMF);
  let d = 0, end = -1;
  for (let j = i; j < src.length; j++) {
    if (src[j] === '{') d++;
    else if (src[j] === '}') { d--; if (d === 0) { end = j; break; } }
  }
  if (end !== -1) {
    console.log('\n===== modeloFisico COMPLETO =====');
    console.log(src.slice(idxMF, end + 1));
  }
}