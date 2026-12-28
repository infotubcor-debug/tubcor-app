const fs = require('fs');
const path = require('path');
const htmlPath = path.join(__dirname, 'Public', 'index.html');
const modPath = path.join(__dirname, 'Public', 'produccion-grupo-module.js');

console.log('Existe produccion-grupo-module.js:', fs.existsSync(modPath));
if (fs.existsSync(modPath)) {
  const mod = fs.readFileSync(modPath, 'utf8');
  console.log('Tamaño módulo:', mod.length, 'bytes');
  console.log('Tiene _toggleProdDesglose:', mod.includes('_toggleProdDesglose'));
}
const html = fs.readFileSync(htmlPath, 'utf8');
const pos = html.indexOf('produccion-grupo-module.js');
console.log('index.html menciona produccion-grupo-module.js:', pos !== -1);
if (pos !== -1) {
  console.log(html.slice(Math.max(0, pos - 120), pos + 120));
}