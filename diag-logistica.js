const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'Public', 'index.html'), 'utf8');

// 1. HTML de la sección LOGÍSTICA BS AS A CBA
let pos = src.indexOf('LOG');
if (pos !== -1) {
  console.log('--- CONTEXTO LOGÍSTICA (HTML) ---');
  console.log(src.slice(Math.max(0, pos - 200), pos + 2500));
}

// 2. Bloque de cálculo logístico dentro de recalcular()
pos = src.indexOf('// --- CALCULO LOGISTICO CUADR');
if (pos === -1) pos = src.indexOf('logTubosPallet');
if (pos !== -1) {
  console.log('\n--- BLOQUE CÁLCULO LOGÍSTICO EN recalcular() ---');
  console.log(src.slice(Math.max(0, pos - 400), pos + 2500));
} else {
  console.log('[NO ENCONTRADO] bloque de cálculo logístico');
}

// 3. IDs de inputs de logística
console.log('\n--- IDs relacionados a logística ---');
['logFleteInput','logTubosPallet','logPallets','logFleteTotal','logFleteKg','logCostoBase','logCoefSugerido',
 'mktLiviano','mktSemi','mktPesado','diam','espesor'].forEach(function(id){
  const i = src.indexOf('id="' + id + '"');
  if (i !== -1) console.log('Existe #' + id + ' en HTML, línea ' + src.slice(0, i).split('\n').length);
});