// update-context.js — Genera CONTEXTO_TUBCOR.txt actualizado (30/12/2026)
const fs = require('fs');
const path = require('path');

const texto = `=============================================================
TUBCOR — CONTEXTO COMPLETO DEL PROYECTO
Última actualización: 30/12/2026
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
- Frontend principal: HTML + Tailwind + JS vanilla en 'Public/index.html'.
- Backend: Node.js + Express ('server.js').
- Base de datos: Supabase (tablas 'state' y 'users').
- Módulos externos en 'Public/' cargados con <script src="..."> (ahora con defer en <head> para los locales):
  - tubcor-extension.js
  - comprobantes-module.js (v4)
  - tablero-module.js
  - empleados-module.js
  - empleados-dash-orden-module.js
  - finanzas-landing.js
  - finanzas-layout-module.js
  - listados-agrupados-module.js
  - cheques-clientes-module.js
  - conciliacion-precios-fix.js
  - recibos-simple-module.js
  - produccion-module.js
  - produccion-grupo-module.js
  - porpagar-acciones-module.js
  - logistica-module.js
  - espesor-calibrador-module.js
- REGLAS DE SCRIPTING:
  - NUNCA usar replace() global con $ o multi-línea sin cuidado (falla por CRLF). Usar slice + indexOf, regex controlada o conteo de llaves.
  - Todo módulo JS nuevo debe inyectarse dentro del <script> principal inline (donde está renderFinanzas), nunca en un <script src=...>.
  - Si se rompe un HTML/diseño: recuperar la sección sana con 'git show <hash>:Public/index.html' e inyectar solo lo necesario.
  - Validar siempre sintaxis de scripts inline con new Function(code) antes de guardar.
  - En load(): forzar cache 'no-store' en fetch('/api/state'), tolerar 304, y asegurar claves de LS.
  - En arrancarApp(): blindar cada render con try/catch.
- Workflow Git: 'git add -A' -> 'git commit -m "..."' -> 'git pull --no-edit' -> 'git push'.
- IMPORTANTE: NO usar 'del *.js' en la raíz (borra server.js). Borrar solo archivos puntuales o 'del fix-*.js' / 'del diag-*.js'.

## 3. SEGURIDAD Y RESPALDOS (AUDITADO)
- Login real en backend (/api/auth/login contra tabla users con scrypt). Token en localStorage. requireAuth protege /api/state.
- Supabase: proyecto activo en organización 'tubcor-db'.
- Cron-job.org: ping a 'https://crkhdmpwvvozguyywrem.supabase.co/auth/v1/health' todos los días 4:00 hs.
- Exportación de respaldos en la App (botones arriba a la derecha):
  - JSON: descarga TUBCOR_backup_AAAA-MM-DD.json con todo STATE.
  - Excel: descarga TUBCOR_Planilla_AAAA-MM-DD.xlsx con hojas Clientes, Catálogo, Presupuestos, Movimientos Bancos, eCheqs y Producción.
- Backups GitHub: workflow backup.yml activo los lunes.

## 4. ESTADO ACTUAL DE LAS PESTAÑAS Y MÓDULOS

- INGENIERÍA:
  - Cálculo de costos, matriz, logística, factor de proceso.
  - Selector de Mercado / Ventaja logística OCULTO (no participa más del precio).
  - 'Guardar en Catálogo': guarda tubo directo sin cliente ni presupuesto, respeta variantes por proveedor.
  - 'Agregar a Stock': borrador para OF de stock sin presupuesto.
  - Memoria Cero: limpia __pesoRealForzado y __tubcorPrecioUnitManual al tipear coeficiente o agregar al carrito.
  - Carga desde Catálogo (flechita verde): usa ID o código, inyecta precio unitario y calcula coeficiente equivalente.
  - Logística Bs As a Cba (logistica-module.js):
    - Pallet base 1000x1200, altura máx. 2000, empaque hexagonal.
    - Calcula automáticamente si conviene Vertical (parados) u Horizontal (acostados).
    - Flete por pallet (configurable en logFleteInput, por defecto usa config.fletePalletBsAs).
    - Coeficiente sugerido único = (precio mercado $/kg + flete por kg) * 0.95.
    - Cartel visible de orientación (verde Vertical / azul Horizontal) con capas/camas, tubos por capa/sección y peso del pallet lleno.
    - El coefAplicado por defecto en recalcular() usa window.__tubcorCoefSugeridoLogistica.
    - El espesor total ahora se multiplica por STATE.config.factorEspesor (calibrado desde Catálogo).
  - Precios de insumos y Gastos Fijos: Guardar / actualizar usan el mes elegido en el selector.

- CATÁLOGO:
  - Árbol Ø -> Largo -> Tubos. Variantes por proveedor.
  - Columnas: CÓDIGO · MEDIDAS · FÓRMULA (FAJAS / FÁBRICAS) · ESPESOR TEÓRICO · ESPESOR REAL · PESO TEÓRICO · PESO REAL · PRECIO LISTA · ACCIONES.
  - En MEDIDAS se muestra el espesor real si está cargado, si no el teórico.
  - Lápiz "Editar Peso / Espesor": pide Peso Real, Precio de Lista Unitario y Espesor real medido (opcional).
  - Eliminar/Editar/Cargar usan ID único (no código).
  - Al catalogar desde 'Agregar a la lista' guarda precioListaUnit y coefLista si están calculados.

- PRESUPUESTOS:
  - Acordeón por mes, lista izquierda y documento derecha.
  - IVA dinámico solo 21% y 0% (sin 10.5%).
  - PDF con empaquetado hexagonal estandarizado.
  - Vista previa ampliada (columna 3/4, papel hasta 1120px, zoom proporcional solo en preview; PDFs intactos).

- OF (ÓRDENES DE FABRICACIÓN):
  - Acordeón por mes, lista izquierda, vista previa derecha, totales abajo.
  - Botón '+ Stock' y etiqueta STOCK; botón 'Asignar a Cliente' convierte OF stock en PRES normal.
  - Suma global de OF tildadas; doble tabla de consumos (Ancho/Gramaje y Por Gramaje) + adhesivos.
  - Vista previa ampliada (mismo zoom que Presupuestos; PDFs intactos).

- PRODUCCIÓN:
  - Registro manual multi-tubo por ítem (produccion-module.js): tabla con Cant. fabricada y peso real por tubo.
  - Historial agrupado por OF (produccion-grupo-module.js) con desglose expandible.
  - KPI de real vs teórico y desvío.
  - Evolución PE (tubcor-extension.js) usa pesoPromedio real con fallback a teórico.

- FINANZAS:
  - Resumen de ingresos y egresos movido ARRIBA, debajo de las solapas, visible en todas las sub-solapas.
  - Por cobrar: 8 KPIs (Total, c/IVA21, s/IVA0, Vencido; Cobrado MES c/s factura, Cobrado AÑO c/s factura). Acciones Cobrar/Comp/Pagos/Cerrar.
  - Por pagar: acciones Pagar, Pagos, Comp. (editar), Cerrar (con diferencia), Eliminar. Tabla a ancho completo debajo de los KPIs.
  - Comprobantes: remitos multi-ítem, facturas A/B parciales, precio unitario editable, pago anticipado, cálculo de pendientes.
  - eCheqs: cobradoDocumento cuenta eCheq desde recepción; acreditar por valor nominal; impuestos/comisiones se ajustan en Conciliación; edición de eCheqs (lápiz).
  - Conciliación: actualizarSaldoReal corrige signo (ingreso si dif>0, ajuste si dif<0).
  - Rentabilidad / Tablero: ventas entregadas (remitos + entregas internas), costo variable, margen, GF, EBITDA simple, flujo caja, CxC/CxP, PE mensual/avance, stock aprox., facturado, eCheqs.
  - Listados de Finanzas agrupados por mes en Bancos, eCheqs, Por pagar, Por cobrar, Comprobantes.
  - Fechas mostradas estandarizadas en dd/mm/aaaa (datos internos siguen en ISO).

- EMPLEADOS:
  - Formulario solo lectura al seleccionar; botón Editar empleado; Cancelar edición.
  - Recibos simplificados: solo Período, Fecha, Neto y Archivo.
  - Editar recibos, transferencias y horas extra con lápiz y botón Cancelar.
  - Dashboard laboral agrupado por año con totales Neto/Pagado/Pendiente por año.
  - Recibos / pagos / horas extra editables.

- CLIENTES:
  - Formulario solo lectura al seleccionar; botón Editar cliente; Cancelar.
  - Muestra saldo a favor disponible (badge) y aviso en la ficha.

- HEADER / ARRANQUE:
  - Botones de Cambiar contraseña y Cerrar sesión insertados en el HTML estático del header (no se duplican).
  - Arranque con caché local: localStorage 'tubcor_state_cache' muestra el último estado al instante y luego refresca en segundo plano con un único GET /api/state.
  - Se eliminaron los 3 PUT de guardado automático durante el arranque.
  - Renders de pestañas ocultas diferidos a switchTab (lazy render).
  - jsPDF cargado con defer.
  - Tailwind sigue por CDN (causa restante de sensación de carga por partes).

## 5. CAMBIOS REALIZADOS EN ESTA SESIÓN (30/12/2026)
- Calibrador automático de espesor con espesorReal desde el Catálogo y factorEspesor (silencioso, no tapa el Bienvenido).
- Catálogo: columnas Espesor Teórico/Real y lápiz con Espesor real; MEDIDAS muestra espesor real si está cargado.
- Header: botones de sesión en HTML estático, en la misma fila que las solapas.
- Vista previa PRES/OF ampliada con zoom proporcional (solo preview, PDFs intactos).
- Arranque más rápido: caché local del estado, menos guards automáticos, lazy render por pestaña, jsPDF defer.
- Fechas estandarizadas dd/mm/aaaa en tablas y modales (sin tocar inputs date ni datos).
- Se movieron los scripts locales al <head> con defer (sigue habiendo demora visual residual por Tailwind CDN).

## 6. PENDIENTES / OBSERVACIONES
- Limpiar archivos de diagnóstico (diag-*.js) que quedaron en algunos commits.
- Destajo / pago por producción a monotributista: en análisis, no implementado.
- Aviso rojo de 'techo' de $3.800: revisar si sigue apareciendo con el nuevo coeficiente de logística.
- Consolidar Gastos Fijos desde Por pagar (idea analizada, no implementada).
- Evaluar migrar Tailwind CDN a CSS compilado local para eliminar la demora visual restante.
- Confirmar que el coeficiente sugerido de Logística sea el único usado en toda la App.

=============================================================
INSTRUCCIÓN PARA LA IA:
"Retomemos TUBCOR. Leé este contexto actualizado. Ya están resueltos calibrador de espesor, columnas del catálogo, header fijo, vista previa ampliada, arranque con caché y fechas dd/mm/aaaa. Preguntame en qué queremos trabajar hoy."
=============================================================
`;

const file = path.join(__dirname, 'CONTEXTO_TUBCOR.txt');
fs.writeFileSync(file, texto, 'utf8');
console.log('✅ Contexto actualizado en:', file);