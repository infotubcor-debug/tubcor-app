const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'Public', 'index.html'), 'utf8');

function linea(pos){ return src.slice(0, pos).split('\n').length; }

function extraerFuncion(nombre){
  const patterns = ['function ' + nombre + '(', 'function ' + nombre + ' (', 'window.' + nombre + ' = function'];
  let start = -1;
  for (const p of patterns) {
    const i = src.indexOf(p);
    if (i !== -1 && (start === -1 || i < start)) start = i;
  }
  if (start === -1) { console.log('\n[NO ENCONTRADO] ' + nombre); return; }
  const i = src.indexOf('{', start);
  let d = 0, end = -1;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (c === '{') d++;
    else if (c === '}') { d--; if (d === 0) { end = j; break; } }
  }
  if (end === -1) { console.log('[SIN CIERRE] ' + nombre); return; }
  console.log('\n===== ' + nombre + ' (línea ' + linea(start) + ') =====');
  console.log(src.slice(start, end + 1).substring(0, 3500));
}

// HTML eCheqs
const idxEc = src.indexOf('id="finsub-echeqs"');
if (idxEc !== -1) {
  const start = src.lastIndexOf('<div', idxEc);
  const next = src.indexOf('<div class="fin-sub"', idxEc + 20);
  console.log('\n--- HTML finsub-echeqs ---');
  console.log(src.slice(start, next !== -1 ? next : start + 4000).substring(0, 4000));
} else {
  console.log('[NO ENCONTRADO] finsub-echeqs');
}

// Funciones de eCheqs
['renderFinEcheqs','acreditarEcheq','depositarEcheq','endosarEcheq','guardarEcheq',
 'registrarEcheq','nuevoEcheq','editarEcheq','eliminarEcheq','cargarEcheq'
].forEach(extraerFuncion);

// HTML Clientes
const idxCliTab = src.indexOf('id="tab-clientes"');
if (idxCliTab !== -1) {
  const end = src.indexOf('</section>', idxCliTab);
  console.log('\n--- HTML tab-clientes ---');
  console.log(src.slice(idxCliTab - 20, end + 10).substring(0, 4500));
}

// Funciones de Clientes
['renderClientes','cargarCliente','seleccionarCliente','guardarCliente',
 'nuevoCliente','eliminarCliente','limpiarCliente','editarCliente'
].forEach(extraerFuncion);

// IDs dentro de eCheqs
if (idxEc !== -1) {
  const next = src.indexOf('<div class="fin-sub"', idxEc + 20);
  const block = src.slice(idxEc, next !== -1 ? next : idxEc + 4000);
  const re = /id=["']([^"']+)["']/g;
  let m; const ids = [];
  while ((m = re.exec(block))) ids.push(m[1]);
  console.log('\n--- IDs dentro de finsub-echeqs ---');
  console.log(ids.join(', '));
}

// IDs dentro de Clientes
if (idxCliTab !== -1) {
  const end = src.indexOf('</section>', idxCliTab);
  const block = src.slice(idxCliTab, end);
  const re = /id=["']([^"']+)["']/g;
  let m; const ids = [];
  while ((m = re.exec(block))) ids.push(m[1]);
  console.log('\n--- IDs dentro de tab-clientes ---');
  console.log(ids.join(', '));
}