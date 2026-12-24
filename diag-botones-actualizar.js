const fs = require('fs');
const path = require('path');

const files = [
  'Public/index.html',
  'Public/tubcor-extension.js',
  'Public/comprobantes-module.js',
  'Public/empleados-module.js',
  'Public/cheques-clientes-module.js',
  'Public/tablero-module.js',
  'Public/finanzas-landing.js'
];

const re = /<(button|a)\b[^>]*>[\s\S]*?<\/\1>/gi;

files.forEach(function(rel){
  const f = path.join(__dirname, rel);
  if (!fs.existsSync(f)) return;
  const txt = fs.readFileSync(f, 'utf8');
  let m; const found = [];
  while ((m = re.exec(txt))) {
    const bloque = m[0];
    const low = bloque.toLowerCase();
    if (low.indexOf('actualizar') !== -1 || low.indexOf('update') !== -1 || low.indexOf('refrescar') !== -1) {
      const onclickMatch = bloque.match(/onclick\s*=\s*"([^"]*)"/i) || bloque.match(/onclick\s*=\s*'([^']*)'/i);
      const idMatch = bloque.match(/id\s*=\s*"([^"]*)"/i) || bloque.match(/id\s*=\s*'([^']*)'/i);
      const text = bloque.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
      const linea = txt.slice(0, m.index).split('\n').length;
      found.push({
        linea,
        texto: text,
        id: idMatch ? idMatch[1] : '',
        onclick: onclickMatch ? onclickMatch[1].slice(0, 140) : ''
      });
    }
  }
  if (found.length) {
    console.log('\n=== ' + rel + ' ===');
    found.forEach(function(b){
      console.log('L' + b.linea + ' | ' + (b.id ? '#'+b.id+' | ' : '') + '[' + b.texto + '] | onclick: ' + (b.onclick || '(ninguno)'));
    });
  }
});

// Buscar también funciones que se llamen o empiecen con "actualizar"
console.log('\n=== FUNCIONES QUE EMPIEZAN CON actualizar/update ===');
files.forEach(function(rel){
  const f = path.join(__dirname, rel);
  if (!fs.existsSync(f)) return;
  const txt = fs.readFileSync(f, 'utf8');
  const reFn = /(?:window\.)?(actualizar\w*|update\w*)\s*=\s*function|function\s+(actualizar\w*|update\w*)\s*\(/gi;
  let m;
  while ((m = reFn.exec(txt))) {
    const nombre = m[1] || m[2];
    const linea = txt.slice(0, m.index).split('\n').length;
    console.log(rel + ' L' + linea + ': ' + nombre);
  }
});