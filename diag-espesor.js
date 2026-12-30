const fs = require('fs');
const path = require('path');

const pubDir = path.join(__dirname, 'Public');
const files = fs.readdirSync(pubDir).filter(f => f.endsWith('.js') || f === 'index.html');

function buscarEnArchivos(needle, antes, despues, max){
  antes = antes || 300; despues = despues || 500; max = max || 6;
  let total = 0;
  files.forEach(function(f){
    const txt = fs.readFileSync(path.join(pubDir, f), 'utf8');
    let pos = -1, c = 0;
    while ((pos = txt.indexOf(needle, pos + 1)) !== -1 && c < max) {
      c++; total++;
      console.log(`\n--- "${needle}" en ${f} (línea ${txt.slice(0,pos).split('\n').length}) ---`);
      console.log(txt.slice(Math.max(0,pos-antes), pos+needle.length+despues));
    }
  });
  if (!total) console.log(`\n[NO ENCONTRADO] "${needle}"`);
}

function extraerFuncion(nombre){
  files.forEach(function(f){
    const txt = fs.readFileSync(path.join(pubDir, f), 'utf8');
    const p1 = txt.indexOf('function ' + nombre + '(');
    const p2 = txt.indexOf('window.' + nombre + ' =');
    const start = p1 !== -1 ? p1 : p2;
    if (start === -1) return;
    const i = txt.indexOf('{', start);
    let d = 0, end = -1;
    for (let j=i;j<txt.length;j++){
      if (txt[j]==='{') d++;
      else if (txt[j]==='}'){ d--; if(d===0){ end=j; break; } }
    }
    if (end === -1) return;
    console.log(`\n===== ${nombre} (en ${f}) =====`);
    console.log(txt.slice(start, end+1).substring(0, 3500));
  });
}

console.log('### modeloFisico ###');
extraerFuncion('modeloFisico');
console.log('\n### capasDesdeIngenieria ###');
extraerFuncion('capasDesdeIngenieria');

console.log('\n### espesoresPorGramaje ###');
buscarEnArchivos('espesoresPorGramaje', 200, 500, 4);

console.log('\n### m.espesor / espesor total ###');
buscarEnArchivos('m.espesor', 200, 300, 6);
buscarEnArchivos('adhSeco', 200, 300, 6);