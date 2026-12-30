const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'Public', 'index.html'), 'utf8');

// 1. HTML de la tabla del catálogo
let pos = src.indexOf('CATÁLOGO MAESTRO DE TUBOS');
if (pos === -1) pos = src.indexOf('CATALOGO MAESTRO DE TUBOS');
if (pos !== -1) {
  console.log('--- HTML CATÁLOGO (contexto) ---');
  console.log(src.slice(Math.max(0, pos - 200), pos + 2500));
} else {
  console.log('[NO ENCONTRADO] título del catálogo');
}

// 2. Buscar "PESO TEÓRICO" en todo el archivo
console.log('\n--- OCURRENCIAS "PESO TEÓRICO" ---');
let p = -1, c = 0;
while ((p = src.indexOf('PESO TEÓRICO', p + 1)) !== -1 && c < 8) {
  c++;
  console.log(`\n#${c} L${src.slice(0,p).split('\n').length}:`);
  console.log(src.slice(Math.max(0, p - 400), p + 600));
}

// 3. Extraer función renderCatalogo completa (conteo de llaves)
const idxRC = src.indexOf('renderCatalogo = function');
const idxRC2 = src.indexOf('function renderCatalogo');
const startRC = idxRC !== -1 ? idxRC : idxRC2;
if (startRC !== -1) {
  const i = src.indexOf('{', startRC);
  let d = 0, end = -1;
  for (let j = i; j < src.length; j++) {
    if (src[j] === '{') d++;
    else if (src[j] === '}') { d--; if (d === 0) { end = j; break; } }
  }
  if (end !== -1) {
    console.log('\n--- renderCatalogo ---');
    console.log(src.slice(startRC, end + 1).substring(0, 6000));
  }
} else {
  console.log('[NO ENCONTRADO] renderCatalogo');
}

// 4. Buscar cómo se insertan filas de tubos y headers (tbody, thead)
['catTabla','catBody','catLista','catalogoBody','catTbody','thead','ESPESOR'].forEach(function(needle){
  let pos = -1, cc = 0;
  while ((pos = src.indexOf(needle, pos + 1)) !== -1 && cc < 4) {
    cc++;
    console.log(`\n--- "${needle}" #${cc} (línea ${src.slice(0,pos).split('\n').length}) ---`);
    console.log(src.slice(Math.max(0, pos - 150), pos + 250));
  }
});