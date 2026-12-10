// update-context.js — Genera el archivo CONTEXTO_TUBCOR.txt automáticamente
const fs = require('fs');
const path = require('path');

const texto = `=============================================================
TUBCOR — CONTEXTO COMPLETO DEL PROYECTO
Última actualización: 10/12/2026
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
  - **Regla de Oro:** Si una función se rompe o se desconfigura el diseño, usar \`git show <commit>:Public/index.html\` para recuperar la función original desde el historial de Git e inyectar los cambios sobre ella.
  - Siempre hacer backup del archivo local y validar con \`node -e\` la sintaxis.
- Workflow Git: \`git pull\` (por el bot de backups) -> \`git add\` -> \`git commit\` -> \`git push\`. Render hace el deploy automático.

## 3. SEGURIDAD (AUDITADO Y BLINDADO)
- **Login Real (Backend):** La App cuenta con una pantalla de login que consulta al servidor (\`/api/auth/login\`). Si el usuario y contraseña son correctos, el servidor devuelve un Token de sesión que se guarda en \`localStorage\`.
- **Middleware \`requireAuth\`:** Todas las rutas de datos (\`/api/state\`) pasan por este "guardaespaldas". Si no hay un Token válido, el servidor devuelve Error 401 y no expone ningún dato.
- **Conexión Encriptada:** Todo el tráfico entre la App, Render y Supabase viaja por HTTPS.

## 4. ESTADO ACTUAL DE LAS PESTAÑAS (DETALLE EXHAUSTIVO)

- **INGENIERÍA:**
  - Cálculo de costos, matriz de precios, panel logístico (pallets), panel de factor de proceso (read-only).
  - **Memoria Cero:** La App limpia las variables \`__pesoRealForzado\` y \`__tubcorPrecioUnitManual\` al tipear coeficientes manuales o agregar al carrito.
  - **Carga desde Catálogo:** Al presionar la flechita verde, se inyecta el precio unitario real del catálogo y se calcula el Coeficiente ($/kg) correcto.

- **CATÁLOGO:**
  - Árbol desplegable (Ø -> Largo -> Tubos) que arranca cerrado.
  - **Variantes por Proveedor:** Diferencia tubos con la misma medida si usan cartón de distinto proveedor.
  - **Precio Unitario:** La tabla muestra el precio de venta unitario (no el $/kg). Se actualiza con el valor del último presupuesto generado.
  - **Edición:** El lápiz permite editar el peso real o sobreescribir el precio unitario a mano.

- **OF (ÓRDENES DE FABRICACIÓN):**
  - **Layout Estandarizado:** Lista a la izquierda, Vista Previa a la derecha, Totales abajo.
  - **Acordeón por Mes:** Los meses son solapas desplegables (sin scroll interno).
  - **Suma Global:** Los totales suman TODAS las OFs tildadas (sin importar el mes).
  - **Consumos de Papel (Doble Tabla):** Detalle por Ancho/Gramaje y Resumen por Gramaje (colores tipo Excel).
  - **Adhesivos:** Suma total de Kg de Adhesivo Húmedo y Seco.
  - **Empaquetado:** Formato estandarizado (ej: "Empaquetado hexagonal de 19 unidades").
  - **Archivado:** Al archivar un Presupuesto, su OF se archiva automáticamente.

- **PRESUPUESTOS:**
  - **Selector de IVA Dinámico:** Se puede elegir IVA 21%, 10,5% o 0% en la vista previa. Afecta la hoja, el PDF y las cuentas en Finanzas.
  - **Acordeón por Mes:** Lista agrupada por meses desplegables sin scroll interno.
  - **Layout:** Lista a la izquierda y Documento a la derecha (diseño de dos columnas exacto para el cliente).
  - **Cálculo exacto:** Congela los centavos para el PDF.
  - **Botón Editar:** Archiva la versión vieja y carga los datos en Ingeniería.

- **FINANZAS:**
  - **Cuentas por Cobrar:** Filtra automáticamente los presupuestos archivados (solo muestra los activos).
  - **Cálculo de IVA:** El total a cobrar respeta el IVA seleccionado (21%, 10,5% o 0%) para cada presupuesto.

- **PRODUCCIÓN:**
  - El desplegable de OF solo muestra las órdenes activas (oculta las archivadas).

## 5. SISTEMAS DE RESPALDO
- Supabase pausa proyectos inactivos: Se solucionó usando cron-job.org (ping diario a Supabase).
- Backups de GitHub: Workflow \`backup.yml\` con permisos \`contents: write\` y \`git add -f\`. Corre todos los lunes.

## 6. PENDIENTES / OBSERVACIONES (Para el próximo chat)
- **Código de Catálogo:** Actualmente el \`codigo\` (ej. 77-100-51) es el mismo para variantes con distinto proveedor. Evaluar si se le quiere agregar un sufijo (ej. 77-100-51-DPM) para distinguirlos visualmente en el árbol.
- **Módulo Producción:** Vincular el módulo de Producción con las OFs entregadas para actualizar automáticamente las barras de progreso del Punto de Equilibrio.

=============================================================
INSTRUCCIÓN PARA LA IA: 
"Retomemos TUBCOR. Leé este contexto actualizado. Ya están resueltos los precios unitarios, el selector de IVA, los consumos y los acordeones por mes. Preguntame en qué queremos trabajar hoy."
=============================================================
`;

const file = path.join(__dirname, 'CONTEXTO_TUBCOR.txt');
fs.writeFileSync(file, texto, 'utf8');
console.log('✅ Archivo de contexto actualizado con el selector de IVA en:', file);