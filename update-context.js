// update-context.js — Genera el archivo CONTEXTO_TUBCOR.txt automáticamente
const fs = require('fs');
const path = require('path');

const texto = `=============================================================
TUBCOR — CONTEXTO COMPLETO DEL PROYECTO
Última actualización: 07/12/2026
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
  - Usar slice + indexOf (anclas) para reemplazos seguros.
  - Para funciones completas, buscar su nombre y usar conteo de llaves \`{}\` para encontrar el final exacto.
  - Para inyectar textos con saltos de línea, usar JSON.stringify().
  - Siempre hacer backup del archivo local y validar con \`node -e\` la sintaxis.
- Workflow Git: \`git pull\` (por el bot de backups) -> \`git add\` -> \`git commit\` -> \`git push\`. Render hace el deploy automático.

## 3. SEGURIDAD (AUDITADO Y BLINDADO)
- **Login Real (Backend):** La App cuenta con una pantalla de login que consulta al servidor (\`/api/auth/login\`). Si el usuario y contraseña son correctos, el servidor devuelve un Token de sesión que se guarda en \`localStorage\`.
- **Middleware \`requireAuth\`:** Todas las rutas de datos (\`/api/state\`) pasan por este "guardaespaldas". Si no hay un Token válido, el servidor devuelve Error 401 y no expone ningún dato.
- **Sin contraseñas en el código:** No hay usuarios ni claves hardcodeadas en el HTML. Los usuarios se validan contra la tabla \`users\` de Supabase.
- **Conexión Encriptada:** Todo el tráfico entre la App, Render y Supabase viaja por HTTPS.

## 4. ESTADO ACTUAL DE LAS PESTAÑAS (DETALLE EXHAUSTIVO)

- **INGENIERÍA:**
  - Cálculo de costos, matriz de precios, panel logístico (pallets), panel de factor de proceso (read-only).
  - **Memoria Cero (Fantasmas):** La App limpia las variables \`__pesoRealForzado\` y \`__tubcorPrecioUnitManual\` al tipear coeficientes manuales o agregar al carrito. Esto garantiza que el precio final se calcule al centavo exacto usando el peso teórico puro sin mezclar datos de otras búsquedas.
  - **Carga desde Catálogo:** Al presionar la flechita verde, se inyecta el precio unitario real del catálogo. La App hace la conversión matemática inversa (Precio Unitario / Peso en Kg) para mostrar el Coeficiente ($/kg) correcto en el panel de resultados.

- **CATÁLOGO:**
  - Árbol desplegable (Ø -> Largo -> Tubos) que arranca cerrado.
  - **Variantes por Proveedor:** El sistema diferencia tubos con la misma medida si usan cartón de distinto proveedor (compara \`fabPrinc\`, \`fabTapa\` y el \`fab\` de cada relleno).
  - **Precio Unitario:** La tabla muestra el precio de venta unitario (no el $/kg). Este precio se actualiza automáticamente con el valor del último presupuesto generado.
  - **Edición:** El botón del lápiz permite editar el peso real o sobreescribir el precio unitario a mano.
  - **Calibrador:** Ya no existe como pestaña. La App lee directamente los pesos reales guardados en el catálogo para los cálculos de calibración.

- **OF (ÓRDENES DE FABRICACIÓN):**
  - **Layout Estandarizado:** Lista a la izquierda, Vista Previa del PDF a la derecha, y Totales debajo de la vista.
  - **Acordeón por Mes:** Los meses son solapas desplegables (sin scroll interno). Arranca abierto el mes más nuevo.
  - **Suma Global:** El panel de totales suma TODAS las OFs que estén tildadas, sin importar de qué mes sean.
  - **Consumos de Papel (Doble Tabla):** 
    1. *Detalle:* Muestra el cartón agrupado por Ancho y Gramaje (sin importar si es Principal, Relleno o Tapa).
    2. *Resumen:* Agrupa solo por Gramaje (con colores estilo Excel) para enviar al proveedor.
  - **Adhesivos:** Suma total de Kg de Adhesivo Húmedo y Seco requeridos para el lote seleccionado.
  - **Empaquetado:** Muestra el formato estandarizado (ej: "Empaquetado hexagonal de 19 unidades (52 paq. + 12 un.)") en la vista previa y en el PDF.
  - **Archivado:** Al archivar un Presupuesto, su OF asociada también se archiva automáticamente.

- **PRESUPUESTOS:**
  - **Acordeón por Mes:** Lista agrupada por meses desplegables sin scroll interno.
  - **Layout:** Lista a la izquierda y Documento a la derecha.
  - **Cálculo exacto:** Al generar el presupuesto, el sistema guarda el precio unitario final en el catálogo y congela el cálculo para que los centavos sumen perfecto en los PDFs.
  - **PDF:** Altura dinámica de fila y muestra de empaquetado en la columna de "Producto / Especificación".
  - **Botón Editar:** Archiva la versión vieja y carga los datos en Ingeniería.

- **FINANZAS, EMPLEADOS, PRODUCCIÓN:** Funcionando (producción se usa para calcular el punto de equilibrio real).

## 5. SISTEMAS DE RESPALDO
- Supabase pausa proyectos inactivos: Se solucionó usando cron-job.org (ping diario a Supabase).
- Backups de GitHub: Workflow \`backup.yml\` con permisos \`contents: write\` y \`git add -f\`. Corre todos los lunes.

## 6. ÚLTIMOS CAMBIOS REALIZADOS (07/12/2026)
- Unificación del layout de OF y PRES (Lista izquierda, Preview derecha, Totales abajo).
- Eliminación de scrolls internos y filtros de fecha en los totales (ahora suma todo lo tildado).
- Implementación de acordeones (desplegables por mes) en las listas de OF y PRES.
- Inyección de la doble tabla de consumos (Ancho/Gramaje y Por Gramaje) con colores.
- Limpieza total de "fantasmas" de peso/precio para cálculos al centavo.
- Se quitó la solapa "Listado" que estorbaba en la pestaña OF.
- Auditoría de seguridad: Confirmado que el login es real, usa Token y las rutas están protegidas con \`requireAuth\`.

## 7. PENDIENTES / OBSERVACIONES (Para el próximo chat)
- **Código de Catálogo:** Actualmente el \`codigo\` (ej. 77-100-51) es el mismo para variantes con distinto proveedor. Evaluar si se le quiere agregar un sufijo (ej. 77-100-51-DPM) para distinguirlos visualmente en el árbol.
- **Módulo Producción:** Vincular el módulo de Producción con las OFs entregadas para actualizar automáticamente las barras de progreso del Punto de Equilibrio.

=============================================================
INSTRUCCIÓN PARA LA IA: 
"Retomemos TUBCOR. Leé este contexto actualizado. La seguridad ya fue auditada y el login es seguro. Preguntame en qué queremos trabajar hoy."
=============================================================
`;

const file = path.join(__dirname, 'CONTEXTO_TUBCOR.txt');
fs.writeFileSync(file, texto, 'utf8');
console.log('✅ Archivo de contexto actualizado con la auditoría de seguridad en:', file);