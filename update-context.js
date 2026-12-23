// update-context.js — Genera el archivo CONTEXTO_TUBCOR.txt actualizado
const fs = require('fs');
const path = require('path');

const texto = `=============================================================
TUBCOR — CONTEXTO COMPLETO DEL PROYECTO
Última actualización: 23/12/2026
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
- Frontend principal: HTML + Tailwind + JS vanilla en \`Public/index.html\`.
- Extensión de paneles extra: \`Public/tubcor-extension.js\` (evolución PE, paneles de precios/GF en Ingeniería y Producción). Se carga al final de \`index.html\`.
- Backend: Node.js + Express (\`server.js\`).
- Base de datos: Supabase (tablas \`state\` y \`users\`).
- REGLAS DE SCRIPTING:
  - NUNCA usar replace() global con $ o multi-línea sin cuidado (falla por CRLF). Usar slice + indexOf / regex controlada / conteo de llaves \`{}\`.
  - Todo módulo JS nuevo debe inyectarse DENTRO del \`<script>\` principal inline (donde está \`renderFinanzas\`), nunca en un \`<script src=...>\`.
  - Si se rompe un HTML/diseño por reemplazo incorrecto: recuperar la sección sana con \`git show <hash>:Public/index.html\` e inyectar solo lo necesario.
  - Validar siempre sintaxis de los scripts inline con \`new Function(code)\` antes de guardar.
  - En \`load()\`: forzar \`cache: 'no-store'\` en \`fetch('/api/state')\`, tolerar 304, y asegurar que las claves de \`LS\` existan (array/objeto) para no cortar la carga.
  - En \`arrancarApp()\`: blindar cada render/llamada con try/catch (\`_safe\`) para que un error en una sección no impida cargar el resto ni dibujar el botón de salir.
- Workflow Git: \`git add -A\` -> \`git commit -m "..."\` -> \`git pull --no-edit\` -> \`git push\`. Render hace deploy automático.

## 3. SEGURIDAD Y RESPALDOS (AUDITADO)
- Login real en backend (\`/api/auth/login\` contra tabla \`users\` con scrypt). Token en localStorage. \`requireAuth\` protege \`/api/state\`.
- Supabase: proyecto activo en organización \`tubcor-db\` (la org \`TUBCOR\` está vacía).
- Cron-job.org: tarea "Ping TUBCOR Supabase" apuntando a \`https://crkhdmpwvvozguyywrem.supabase.co/auth/v1/health\` todos los días 4:00 hs (200 OK).
- **Exportación de respaldos en la App:** botones arriba a la derecha (junto a las pestañas):
  - **JSON:** descarga \`TUBCOR_backup_AAAA-MM-DD.json\` con todo \`STATE\`.
  - **Excel:** descarga \`TUBCOR_Planilla_AAAA-MM-DD.xlsx\` (SheetJS CDN on-demand) con hojas: Clientes, Catálogo, Presupuestos, Movimientos Bancos, eCheqs y Producción (real vs teórico).
- Backups GitHub: workflow \`backup.yml\` activo los lunes.

## 4. ESTADO ACTUAL DE LAS PESTAÑAS

- **INGENIERÍA:**
  - Cálculo de costos, matriz, logística, factor de proceso.
  - **Guardar en Catálogo:** botón \`guardarTuboEnCatalogoDirecto()\` (sin cliente ni presupuesto), respeta variantes por proveedor (\`fabPrinc\`, \`fabTapa\`, \`fab\` rellenos).
  - **Agregar a Stock:** botón \`agregarItemStock()\` + caja borrador amarilla \`#stockPendientesBox\` (\`STATE.pendientesStock\`) para armar OF independiente de Presupuesto.
  - **Memoria Cero:** limpia \`__pesoRealForzado\` y \`__tubcorPrecioUnitManual\` al tipear coeficiente o agregar al carrito.
  - **Carga desde Catálogo:** flechita verde inyecta precio unitario y calcula coeficiente equivalente (\$/kg).

- **CATÁLOGO:**
  - Árbol Ø -> Largo -> Tubos. Variantes por proveedor.
  - Muestra \`precioListaUnit\` (unitario), actualizado por último presupuesto. Lápiz edita peso real y precio unitario.
  - Calibrador oculto (lee pesos reales del catálogo).

- **OF (ÓRDENES DE FABRICACIÓN):**
  - Layout: lista izquierda (acordeón por mes, sin scroll interno), vista previa derecha, totales abajo.
  - Botón **"+ Stock"** y etiqueta \`STOCK\` (\`esStock: true\`). Botón **Asignar a Cliente** (\`asignarClienteAStockOF\`) convierte OF de stock en PRES normal (\`ivaPct: 21\`, observaciones estándar).
  - Suma global de todas las OF tildadas (sin filtro de mes). Doble tabla de consumos (Ancho/Gramaje y Por Gramaje con colores) + adhesivos húmedo/seco + tubos a fabricar y paquetes.

- **PRESUPUESTOS:**
  - Acordeón por mes, lista izquierda y documento derecha.
  - IVA dinámico solo **21% y 0%** (se quitó 10,5%). Descuento pronto pago.
  - PDF con empaquetado estandarizado ("Empaquetado hexagonal de 19 unidades..."). Cálculos con centavos congelados.

- **FINANZAS:**
  - **Por cobrar (8 KPIs en 2 filas):**
    - Fila 1: Total por cobrar · Por cobrar c/IVA 21% (con factura) · Por cobrar s/IVA 0% (sin factura) · Vencido +30 días.
    - Fila 2: Cobrado MES con factura · Cobrado MES sin factura · Cobrado AÑO con factura · Cobrado AÑO sin factura. (Cobrado usa fecha de movBancos/eCheqs y clasifica por presencia de \`p.facturas\`).
  - Tabla Saldos por documento (filtra archivados y saldos <= \$0,10). Botones: **Cobrar**, **Comp.**, **Pagos**, **Cerrar** (anula saldo restante y archiva).
  - **Comprobantes (solapa):** lista presupuestos activos con estado (Venta interna / Con remito sin factura / Facturado parcial / Facturado completo).
    - Múltiples **Remitos** (\`p.remitos\`): al guardar, \`sincronizarProduccionRemitos()\` suma automáticamente la diferencia a \`STATE.produccion\` sin duplicar.
    - Múltiples **Facturas A/B** (\`p.facturas\`) parciales o totales, importe auto-calculado editable, CAE, check pago anticipado, asociación a remitos.
    - No auto-archiva al cobrar factura parcial hasta completar unidades (salvo botón Cerrar).
  - **eCheqs:** \`cobradoDocumento()\` cuenta todo eCheq del presupuesto desde que ingresa (en cartera). \`acreditarEcheq()\` acredita valor nominal completo a Bancos. Impuestos/comisiones se ajustan luego en **Conciliación** ("Actualizar saldo real").
  - **Cobro con excedente:** en \`registrarCobro()\` detecta si paga de más y ofrece guardar en \`STATE.saldosAFavor\` (pendiente de persistencia en LS y UI para aplicarlo).

- **PRODUCCIÓN:**
  - Registro mensual: \`kg de tubos (real)\` = \`cantidad × pesoPromedio / 1000\`; debajo muestra \`Teórico (fórmula)\` y \`Desvío real kg / %\`.
  - Historial con kg reales. Consumos de cartón/adhesivo por fórmula.
  - **Evolución hacia el Punto de Equilibrio** (en \`tubcor-extension.js\`): usa \`pesoPromedio\` real con fallback a teórico.

## 5. PENDIENTES (Para el próximo chat)
- **Saldos a favor de clientes (ÚNICO PENDIENTE ACTIVO):**
  - Persistir \`saldosAFavor\` en \`LS\` (hoy no está en \`LS\`, por lo que no se guarda en Supabase).
  - Mostrar saldo a favor disponible en Clientes.
  - Permitir aplicar saldo a favor como pago en un presupuesto/cobro (descontando deuda y marcando consumido el crédito).

## 6. DESCARTADOS / NO HACER
- Avisos/circular masiva y aumento masivo por suba de cartón.
- Sufijo de proveedor en código de catálogo.

=============================================================
INSTRUCCIÓN PARA LA IA:
"Retomemos TUBCOR. Leé este contexto actualizado. Lo único pendiente es terminar Saldos a favor de clientes (persistencia, vista en Clientes y aplicación en cobros)."
=============================================================
`;

const file = path.join(__dirname, 'CONTEXTO_TUBCOR.txt');
fs.writeFileSync(file, texto, 'utf8');
console.log('✅ Contexto actualizado en:', file);