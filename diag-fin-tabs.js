const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'Public', 'index.html'), 'utf8');

// 1. Ver cómo se manejan las sub-solapas de Finanzas
console.log('--- APARICIONES finSubTabs ---');
let p = -1, c = 0;
while ((p = src.indexOf('finSubTabs', p + 1)) !== -1 && c < 10) {
  c++;
  console.log(`\n#${c}:`, src.slice(Math.max(0, p - 250), p + 350).replace(/\n/g, ' '));
}

console.log('\n--- APARICIONES finsub- ---');
p = -1; c = 0;
while ((p = src.indexOf('finsub-', p + 1)) !== -1 && c < 10) {
  c++;
  console.log(`\n#${c}:`, src.slice(Math.max(0, p - 150), p + 250).replace(/\n/g, ' '));
}

console.log('\n--- APARICIONES data-fintab ---');
p = -1; c = 0;
while ((p = src.indexOf('data-fintab', p + 1)) !== -1 && c < 10) {
  c++;
  console.log(`\n#${c}:`, src.slice(Math.max(0, p - 150), p + 250).replace(/\n/g, ' '));
}

// 2. Ver switchTab cuando entra a finanzas
console.log('\n--- switchTab finanzas ---');
const idx = src.indexOf("name === 'finanzas'");
if (idx !== -1) console.log(src.slice(Math.max(0, idx - 250), idx + 450));

// 3. Ver renderFinanzas y el panel inicial
const idxFin = src.indexOf('function renderFinanzas');
if (idxFin !== -1) console.log('\n--- renderFinanzas (inicio) ---\n' + src.slice(idxFin, idxFin + 800));