const fs = require('fs');
const path = require('path');
const pub = path.join(__dirname, 'Public');
const files = fs.readdirSync(pub).filter(f => f.endsWith('.js') || f === 'index.html');

files.forEach(function(file){
  const txt = fs.readFileSync(path.join(pub, file), 'utf8').replace(/\r\n/g, '\n');
  const lines = txt.split('\n');
  const hits = [];

  lines.forEach(function(line, i){
    const hasFecha = /fecha|vencimiento|emision|fechaDeposito|fechaAcreditacion|fechaCierre|fechaUso|ultimaConciliacion|fechaAlta|fechaVto/i.test(line);
    if (!hasFecha) return;

    const usesFormato = line.indexOf('formatoFecha') !== -1;
    const isInput = /type=["']date["']/.test(line) || /value=/.test(line) && /fecha/i.test(line) && /<input/.test(line);
    const isTemplate = /\$\{[^}]*fecha/i.test(line) || /\$\{[^}]*vencimiento/i.test(line);

    if (isTemplate || usesFormato || /esc\([^)]*fecha/i.test(line) || /esc\([^)]*vencimiento/i.test(line)) {
      hits.push({ i: i + 1, line: line.trim(), usesFormato, isTemplate, isInput });
    }
  });

  if (hits.length) {
    console.log('\n=== ' + file + ' ===');
    hits.forEach(function(h){
      console.log('L' + h.i + (h.usesFormato ? ' [OK formatoFecha]' : ' [REVISAR]') + (h.isInput ? ' [input]' : '') + ': ' + h.line.slice(0, 220));
    });
  }
});