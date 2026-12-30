const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'Public', 'index.html'), 'utf8');

function extraerFuncion(nombre){
  const patterns = ['function ' + nombre + '(', 'window.' + nombre + ' = function'];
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
  console.log(src.slice(start, end + 1).substring(0, 3500));
}

extraerFuncion('agregarHeaderUsuario');
extraerFuncion('mostrarCambioPassword');
extraerFuncion('arrancarApp');

// Buscar textos de los botones en todo el archivo
['Cerrar sesión', 'Cambiar contraseña', 'fa-key', 'fa-right-from-bracket', 'headerUser'].forEach(function(needle){
  let pos = -1, c = 0;
  while ((pos = src.indexOf(needle, pos + 1)) !== -1 && c < 6) {
    c++;
    console.log(`\n--- "${needle}" #${c} (línea ${src.slice(0,pos).split('\n').length}) ---`);
    console.log(src.slice(Math.max(0, pos - 200), pos + 300));
  }
});