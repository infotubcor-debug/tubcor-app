const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'Public', 'index.html'), 'utf8');

// 1) Buscar localStorage.getItem('tubcor_session') y contexto
console.log('=== localStorage tubcor_session ===');
let p = -1, c = 0;
while ((p = src.indexOf("tubcor_session", p + 1)) !== -1 && c < 12) {
  c++;
  console.log(`\n#${c} (línea ${src.slice(0,p).split('\n').length}):`);
  console.log(src.slice(Math.max(0, p - 300), p + 400));
}

// 2) Buscar el bloque de arranque / init al final del script
console.log('\n=== POSIBLES BLOQUES DE ARRANQUE ===');
['DOMContentLoaded', 'window.onload', 'async function init', 'function init(', '(async () =>', '(async function'].forEach(function(needle){
  let pos = -1, cc = 0;
  while ((pos = src.indexOf(needle, pos + 1)) !== -1 && cc < 4) {
    cc++;
    console.log(`\n--- "${needle}" #${cc} (línea ${src.slice(0,pos).split('\n').length}) ---`);
    console.log(src.slice(Math.max(0, pos - 250), pos + 700));
  }
});

// 3) Ver cómo se muestra/oculta el login (mostrarLogin, loginBg, etc.)
console.log('\n=== mostrarLogin / login modal ===');
['mostrarLogin', 'loginBg', 'loginModal', 'modal-bg'].forEach(function(needle){
  let pos = -1, cc = 0;
  while ((pos = src.indexOf(needle, pos + 1)) !== -1 && cc < 4) {
    cc++;
    console.log(`\n--- "${needle}" #${cc} (línea ${src.slice(0,pos).split('\n').length}) ---`);
    console.log(src.slice(Math.max(0, pos - 250), pos + 400));
  }
});

// 4) Últimas 150 líneas del script (por si el init está al final)
const lines = src.split(/\r?\n/);
console.log('\n=== ÚLTIMAS 120 LÍNEAS ===');
console.log(lines.slice(-120).join('\n'));