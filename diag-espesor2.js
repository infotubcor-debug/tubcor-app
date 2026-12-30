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

['modeloFisico','renderCalibrador','calPrevia','limpiarCalibrador','renderTablasEspesores','recalcularFactoresPorSegmento'].forEach(extraerFuncion);

const idxCal = src.indexOf('id="tab-calibrador"');
if (idxCal !== -1) {
  const end = src.indexOf('</section>', idxCal);
  console.log('\n--- HTML tab-calibrador ---');
  console.log(src.slice(idxCal - 50, end + 10).substring(0, 5000));
} else {
  console.log('[NO ENCONTRADO] tab-calibrador');
}

let p = -1, c = 0;
while ((p = src.indexOf('__pesoRealForzado', p + 1)) !== -1 && c < 10) {
  c++;
  console.log(`\n--- __pesoRealForzado #${c} (línea ${src.slice(0,p).split('\n').length}) ---`);
  console.log(src.slice(Math.max(0,p-250), p+250));
}