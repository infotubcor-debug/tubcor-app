const fs = require('fs');
const path = require('path');

const files = ['Public/index.html', 'Public/tubcor-extension.js', 'Public/logistica-module.js'];

files.forEach(function(rel){
  const f = path.join(__dirname, rel);
  if (!fs.existsSync(f)) return;
  const txt = fs.readFileSync(f, 'utf8');

  console.log('\n========================================');
  console.log('ARCHIVO:', rel);
  console.log('========================================');

  // 1) Buscar ingMercado, tubcorMatriz, ingSegInfo, cambiarTipoMercado
  ['ingMercado','tubcorMatriz','ingSegInfo','cambiarTipoMercado','rSegLabel','rAvisoTecho'].forEach(function(needle){
    let pos = -1, c = 0;
    while ((pos = txt.indexOf(needle, pos + 1)) !== -1 && c < 6) {
      c++;
      const linea = txt.slice(0, pos).split('\n').length;
      console.log(`\n--- "${needle}" #${c} (línea ${linea}) ---`);
      console.log(txt.slice(Math.max(0, pos - 220), pos + 280));
    }
  });
});

// Extraer función cambiarTipoMercado y recalcular (solo la parte de mercado/coef)
const html = fs.readFileSync(path.join(__dirname, 'Public', 'index.html'), 'utf8');

function extraerFuncion(nombre){
  const p1 = html.indexOf('function ' + nombre + '(');
  const p2 = html.indexOf('window.' + nombre + ' =');
  const start = p1 !== -1 ? p1 : p2;
  if (start === -1){ console.log('\n[NO ENCONTRADO] ' + nombre); return; }
  const i = html.indexOf('{', start);
  let d = 0, end = -1;
  for (let j=i;j<html.length;j++){
    if (html[j]==='{') d++;
    else if (html[j]==='}'){ d--; if(d===0){ end=j; break; } }
  }
  if (end === -1) return;
  console.log('\n===== ' + nombre + ' =====');
  console.log(html.slice(start, end+1).substring(0, 3000));
}

extraerFuncion('cambiarTipoMercado');