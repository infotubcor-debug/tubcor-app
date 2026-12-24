const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, 'Public', 'index.html'), 'utf8');
const ext  = fs.readFileSync(path.join(__dirname, 'Public', 'tubcor-extension.js'), 'utf8');

function fn(txt, nombre){
  const patterns = ['function ' + nombre + '(', 'function ' + nombre + ' (', 'window.' + nombre + ' = function', 'window.' + nombre + ' = async function'];
  let start = -1;
  for (const p of patterns){
    const i = txt.indexOf(p);
    if (i !== -1 && (start === -1 || i < start)) start = i;
  }
  if (start === -1){ console.log('\n[NO ENCONTRADO] ' + nombre); return; }
  const i = txt.indexOf('{', start);
  let d = 0, end = -1;
  for (let j=i;j<txt.length;j++){
    if (txt[j]==='{') d++;
    else if (txt[j]==='}'){ d--; if(d===0){ end=j; break; } }
  }
  if (end === -1) return;
  console.log('\n===== ' + nombre + ' =====');
  console.log(txt.slice(start, end+1));
}

console.log('### saldoCuenta y movimientos tipo ajuste ###');
fn(html, 'saldoCuenta');

console.log('\n### Buscar "tipo === \'ajuste\'" en index.html ###');
let p = -1, c = 0;
while ((p = html.indexOf("'ajuste'", p + 1)) !== -1 && c < 6){
  c++;
  console.log(`\n#${c} (línea ${html.slice(0,p).split('\n').length}):`);
  console.log(html.slice(Math.max(0,p-200), p+200));
}

console.log('\n### Selector de mes en Precios (extensión) ###');
['preciosMesExt','gfMesExt','preciosMes','preciosMesSel'].forEach(function(id){
  const pos = ext.indexOf(id);
  if (pos !== -1) console.log(`"${id}" encontrado en extensión, línea ${ext.slice(0,pos).split('\n').length}`);
});
['preciosMesExt','gfMesExt'].forEach(function(id){
  const pos = html.indexOf(id);
  if (pos !== -1) console.log(`"${id}" encontrado en index.html, línea ${html.slice(0,pos).split('\n').length}`);
});

console.log('\n### Funciones de carga de mes en Precios ###');
fn(ext, 'tubcorCargarMesPreciosUI');
fn(ext, 'tubcorGuardarPrecios');
fn(ext, 'leerPreciosUI');
fn(ext, 'renderEstadoPrecios');