// update-context.js — Genera el archivo CONTEXTO_TUBCOR.txt automáticamente
const fs = require('fs');
const path = require('path');

const texto = `=============================================================
TUBCOR — CONTEXTO COMPLETO DEL PROYECTO
Última actualización: 22/12/2026
=============================================================

## 1. INFORMACIÓN GENERAL
Dueño: Leandro Oviedo
Empresa: TUBCOR S.A.S. — CUIT 30-71853010-1
Ubicación: Camino Santa Bárbara 1448, CP 5014, Córdoba, Argentina.
Producto: Tubos de cartón espiralados (papel higiénico, embalaje, industrial).
Repositorio: https://github.com/infotubcor-debug/tubcor-app
App: https://tubcor-app.onrender.com
Supabase ref: crkhdmpwvvozguyywrem

## 2. ARQUITECTURA Y REGLAS DE CÓDIGO (CRÍTICO)
- Frontend: HTML + Tailwind + JS vanilla en un solo archivo \`Public/index.html\`.
- Backend: Node.js + Express (\`server.js\`).
- Base de datos: Supabase (tablas \`state\` y \`users\`).
- REGLAS DE SCRIPTING:
  - NUNCA usar replace() con $ o multi-línea (falla por CRLF).
  - Usar slice + indexOf (anclas) o regex controlada para reemplazos seguros.
  - Para funciones completas, buscar su nombre y usar conteo de llaves \`{}\` para encontrar el final exacto.
  - **CRÍTICO:** Todo módulo JS nuevo debe inyectarse dentro del \`<script>\` principal inline (aquel que contiene \`renderFinanzas\`), NUNCA en el último \`</script>\` del archivo (suele ser un script externo con \`src=\` y el navegador lo ignora).
  - **Recuperación ante roturas de diseño:** Si una función se rompe visualmente, usar \`git show <commit>:Public/index.html\` para recuperar la función original desde Git e inyectar el cambio encima.
  - Siempre validar sintaxis de todos los scripts inline antes de guardar.
  - Siempre hacer \`git pull --no-edit\` antes de \`git push\` porque el bot de backups sube archivos los lunes (evita rechazo de push).
- Workflow Git: \`git add -A\` -> \`git commit\` -> \`git pull --no-edit\` -> \`git push\`. Render hace deploy automático.

## 3. SEGURIDAD Y RESPALDOS (AUDITADO)
- **Login Real (Backend):** Endpoint \`/api/auth/login\` valida contra tabla \`users\` en Supabase con \`crypto.scryptSync\`. Devuelve token guardado en \`localStorage\`. Middleware \`requireAuth\` protege \`/api/state\` (Error 401 sin token válido).
- **Supabase Organización:** El proyecto activo está en la organización \`tubcor-db\` (la org \`TUBCOR\` está vacía, se puede borrar).
- **Cron-job.org (Anti-pausa Supabase):** Tarea "Ping TUBCOR Supabase" actualizada a URL pública \`https://crkhdmpwvvozguyywrem.supabase.co/auth/v1/health\` (sin clave), programada todos los días 4:00 hs, probada con 200 OK.
- **Backups GitHub:** Workflow \`backup.yml\` activo los lunes.

## 4. ESTADO ACTUAL DE LAS PESTAÑAS

- **INGENIERÍA:**
  - Cálculo de costos, matriz de precios, logística (pallets), factor de proceso.
  - **Guardar en Catálogo:** Botón \`guardarTuboEnCatalogoDirecto()\` reemplazó a los viejos botones de receta (Fajas/Tubo). Permite catalogar un tubo sin cliente ni presupuesto, respetando variantes por proveedor (\`fabPrinc\`, \`fabTapa\`, \`fab\` de rellenos) y guardando peso real, precio unitario y coeficiente si están calculados.
  - **Memoria Cero:** limpia \`__pesoRealForzado\` y \`__tubcorPrecioUnitManual\` al tipear coeficientes o agregar al carrito.
  - **Carga desde Catálogo (flechita verde):** inyecta precio unitario y calcula coeficiente equivalente (\$/kg).

- **CATÁLOGO:**
  - Árbol desplegable (Ø -> Largo -> Tubos).
  - Variantes por proveedor.
  - Muestra Precio Unitario (\`precioListaUnit\`), no \$/kg. Se actualiza automáticamente al generar presupuestos.
  - Lápiz edita peso real y precio unitario a mano.
  - Calibrador oculto; lee pesos reales del catálogo.

- **OF Y PRESUPUESTOS:**
  - Layout estandarizado: lista izquierda (acordeón por mes, sin scroll interno), documento derecha, totales debajo.
  - Presupuestos: selector IVA dinámico (solo 21% y 0%), descuento pronto pago, PDF dinámico, empaquetado estandarizado ("Empaquetado hexagonal de 19 unidades").
  - OF: suma global de todas las OFs tildadas (sin filtro de mes), doble tabla de consumos de cartón (Ancho/Gramaje y Por Gramaje estilo Excel), adhesivos húmedo/seco, sincronización de archivado con presupuestos.

- **FINANZAS:**
  - **Por Cobrar:** filtra archivados, ignora saldos <= \$0,10. Toma importe facturado si hay facturas cargadas. Botones: Cobrar, Comp., Pagos, Cerrar (anula saldo con diferencia y archiva). Detecta pagos en exceso y guarda \`STATE.saldosAFavor\` (registro en cliente, UI de aplicación pendiente).
  - **Comprobantes (Nueva solapa):** lista presupuestos activos con estado (Venta interna sin factura ni remito / Con remito sin factura / Facturado parcial / Facturado completo).
    - Soporta múltiples Remitos por presupuesto (\`p.remitos\`). Al guardar un remito, \`sincronizarProduccionRemitos()\` registra automáticamente la diferencia en \`STATE.produccion\` sin duplicar.
    - Soporta múltiples Facturas A/B parciales o totales (\`p.facturas\`), con importe proporcional auto-calculado editable, CAE opcional, check "Pago anticipado" y asociación a remitos.
    - Un presupuesto no se archiva automáticamente al cobrar una factura parcial hasta completar todas las unidades (o usar "Cerrar").
  - **eCheqs:** \`cobradoDocumento()\` cuenta cualquier eCheq vinculado al presupuesto como cobrado desde que se recibe (en cartera). \`acreditarEcheq()\` acredita el valor nominal completo a Bancos. Los impuestos/comisiones se ajustan luego desde **Conciliación** ("Actualizar saldo real").
  - **IVA y KPIs:** separado Facturado Mes (21%) y No Facturado Mes (0%). 5 KPIs en una fila.

- **PRODUCCIÓN:** Se nutre manualmente o automáticamente desde remitos. Muestra historial, necesidades de compra con merma y avance hacia el Punto de Equilibrio.

## 5. PENDIENTES / OBSERVACIONES (Para el próximo chat)
- **OF independiente del Presupuesto:** permitir generar OF sin presupuesto para fabricar stock y luego remitir/facturar.
- **Saldos a Favor en UI:** mostrar saldo acumulado en Clientes y permitir aplicarlo en un presupuesto nuevo.
- **Avisos de aumento de cartón:** cláusula automática en PDF de presupuestos sobre validez/variación de materia prima; botón de circular masiva para clientes; aumento masivo por % en Catálogo.
- **Código de Catálogo con proveedor:** evaluar sufijo (ej. 77-100-51-DPM) para variantes.
- **PDF de Remito / Factura:** generar comprobantes imprimibles desde la App si se requiere.

=============================================================
INSTRUCCIÓN PARA LA IA: 
"Retomemos TUBCOR. Leé este contexto actualizado. Ya están resueltos Comprobantes/Facturas/Remitos parciales, eCheqs, guardado directo en catálogo y finanzas. Preguntame en qué queremos trabajar hoy."
=============================================================
`;

const file = path.join(__dirname, 'CONTEXTO_TUBCOR.txt');
fs.writeFileSync(file, texto, 'utf8');
console.log('✅ Archivo de contexto actualizado en:', file);