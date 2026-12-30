const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'Public', 'index.html'), 'utf8');

// Extraer función manejando destructuring en parámetros
function extraerFuncionBody(nombre){
  const idx = src.indexOf('function ' + nombre);
  if (idx === -1) { console.log('\n[NO ENCONTRADO] ' + nombre); return; }
  // Buscar el paréntesis de cierre de parámetros
  let p = src.indexOf('(', idx);
  let depthP = 0, endParams = -1;
  for (let i = p; i < src.length; i++) {
    const c = src[i];
    if (c === '(') depthP++;
    else if (c === ')') { depthP--; if (depthP === 0) { endParams = i; break; } }
  }
  if (endParams === -1) return;
  const bodyStart = src.indexOf('{', endParams);
  if (bodyStart === -1) return;
  let d = 0, end = -1;
  for (let j = bodyStart; j < src.length; j++) {
    if (src[j] === '{') d++;
    else if (src[j] === '}') { d--; if (d === 0) { end = j; break; } }
  }
  if (end === -1) return;
  console.log('\n===== ' + nombre + ' =====');
  console.log(src.slice(idx, end + 1).substring(0, 4000));
}

['modeloFisico','registrarPesaje','cargarTuboEnIngenieria','renderCalibrador'].forEach(extraerFuncionBody);

// Ver cómo se guarda el espesorReal en catálogo (si existe)
console.log('\n--- OCURRENCIAS espesorReal ---');
let p = -1, c = 0;
while ((p = src.indexOf('espesorReal', p + 1)) !== -1 && c < 20) {
  c++;
  console.log(`\n#${c} L${src.slice(0,p).split('\n').length}:`);
  console.log(src.slice(Math.max(0, p - 200), p + 250).replace(/\n/g, ' '));
}

// Ver dónde se usa modeloFisico y m.espesor
console.log('\n--- OCURRENCIAS modeloFisico ---');
p = -1; c = 0;
while ((p = src.indexOf('modeloFisico', p + 1)) !== -1 && c < 10) {
  c++;
  console.log(`\n#${c} L${src.slice(0,p).split('\n').length}:`);
  console.log(src.slice(Math.max(0, p - 150), p + 250).replace(/\n/g, ' '));
}

// Ver si hay algo de calibración de espesores
['espesoresPorGramaje','tablaEspesoresBody','eliminarGramajeEspesor','agregarGramajeEspesor'].forEach(function(needle){
  let pos = -1, cc = 0;
  while ((pos = src.indexOf(needle, pos + 1)) !== -1 && cc < 6) {
    cc++;
    console.log(`\n--- "${needle}" #${cc} (línea ${src.slice(0,pos).split('\n').length}) ---`);
    console.log(src.slice(Math.max(0, pos - 200), pos + 300));
  }
});