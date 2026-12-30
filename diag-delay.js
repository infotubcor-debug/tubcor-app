const fs = require('fs');
const path = require('path');

const pubDir = path.join(__dirname, 'Public');
const htmlPath = path.join(pubDir, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

// 1) Orden de scripts externos en index.html
console.log('=== ORDEN DE <script src> EN index.html ===');
const reScript = /<script[^>]+src=["']([^"']+)["'][^>]*>/gi;
let m;
while ((m = reScript.exec(html))) {
  console.log(m[1]);
}

// 2) Buscar setTimeout / setInterval en todos los JS y en index.html
const files = fs.readdirSync(pubDir).filter(f => f.endsWith('.js'));
files.push('index.html');

console.log('\n=== TEMPORIZADORES EN Public/*.js y index.html ===');
files.forEach(function(f){
  const full = path.join(pubDir, f);
  const txt = fs.readFileSync(full, 'utf8');
  const lines = txt.split(/\r?\n/);
  const hits = [];
  lines.forEach(function(line, i){
    if (line.indexOf('setTimeout') !== -1 || line.indexOf('setInterval') !== -1) {
      hits.push({ linea: i + 1, texto: line.trim().slice(0, 180) });
    }
  });
  if (hits.length) {
    console.log('\n--- ' + f + ' (' + hits.length + ') ---');
    hits.forEach(function(h){
      console.log('L' + h.linea + ': ' + h.texto);
    });
  }
});

console.log('\n=== FIN DIAGNÓSTICO ===');