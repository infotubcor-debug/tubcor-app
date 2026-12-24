const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, 'Public', 'index.html'), 'utf8');
const ext  = fs.readFileSync(path.join(__dirname, 'Public', 'tubcor-extension.js'), 'utf8');

function ctx(txt, needle, before, after, max){
  before = before || 400; after = after || 400; max = max || 3;
  let pos = -1, c = 0;
  while ((pos = txt.indexOf(needle, pos + 1)) !== -1 && c < max){
    c++;
    console.log(`\n--- "${needle}" #${c} (línea ${txt.slice(0,pos).split('\n').length}) ---`);
    console.log(txt.slice(Math.max(0,pos-before), pos+needle.length+after));
  }
  if (!c) console.log(`[NO ENCONTRADO] "${needle}"`);
}

function fn(txt, nombre){
  const idx = txt.indexOf('function ' + nombre);
  const idxW = txt.indexOf('window.' + nombre + ' =');
  const start = idx !== -1 ? idx : idxW;
  if (start === -1){ console.log('\n[NO ENCONTRADO] ' + nombre); return; }
  const i = txt.indexOf('{', start);
  let d = 0, end = -1;
  for (let j=i;j<txt.length;j++){
    if (txt[j]==='{') d++;
    else if (txt[j]==='}'){ d--; if(d===0){ end=j; break; } }
  }
  if (end===-1) return;
  console.log('\n===== ' + nombre + ' =====');
  console.log(txt.slice(start, end+1));
}

console.log('### 1) BOTÓN ACTUALIZAR EN FINANZAS ###');
ctx(html, 'onclick="renderFinanzas()"', 300, 200, 3);
console.log('\n--- Contexto del select AÑO/MES de Finanzas ---');
ctx(html, 'finAnio', 200, 400, 2);

console.log('\n### 2) BOTÓN ACTUALIZAR RECETA ###');
ctx(html, 'Actualizar receta', 400, 400, 2);
fn(html, 'guardarRecetaDesdeForm');
ctx(html, 'calculadoraRecetaContenido', 200, 1200, 1);

console.log('\n### 3) BOTÓN ACTUALIZAR SALDO REAL ###');
fn(html, 'actualizarSaldoReal');

console.log('\n### 4) BOTONES GUARDAR/ACTUALIZAR EN EXTENSIÓN ###');
fn(ext, 'tubcorGuardarMesGF');
fn(ext, 'tubcorGuardarPrecios');
ctx(ext, 'Guardar / actualizar', 300, 300, 3);