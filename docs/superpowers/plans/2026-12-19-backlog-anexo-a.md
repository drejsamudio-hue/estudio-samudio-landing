# Backlog técnico del Anexo A — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Medición de conversiones verificable y una landing más mantenible (datos, lógica y estilos compartidos), sin cambios visibles salvo el contraste del placeholder.

**Architecture:** Sitio Jekyll en GitHub Pages. `index.html` pasa a ser procesado por Jekyll (front matter vacío) para consumir `_data/wizard.json` y los includes compartidos con `_layouts/default.html`. La lógica de clasificación vive en `_includes/wizard-logic.js` (UMD), volcada en línea en la landing y requerible desde Node para los tests. Ninguna tarea agrega peticiones de red a la landing.

**Tech Stack:** Jekyll (gema `github-pages`), JS vanilla, `node --test` (Node 22), Playwright preinstalado para verificación visual.

**Spec:** `docs/superpowers/specs/2026-12-19-backlog-anexo-a-design.md`

## Global Constraints

- Cero cambios visibles en la landing salvo el color del placeholder (`#B0A896` → `#766B5A`).
- Ningún dato personal llega a GA4; la lista blanca de `samudioTrack` (`assets/cta-measurement.js:4`) no se amplía.
- Solo plugins de la lista blanca de GitHub Pages; no se agregan gemas.
- La medición sigue bloqueada fuera de `^(www\.)?consumidormisiones\.com\.ar$` y para navegadores automatizados.
- Tests: `node --test tests/` debe pasar entero al cierre de cada tarea.
- Commits con el pie de atribución vigente de la sesión.

## Review Focus

1. **Liquid rompiendo el JS de la landing:** al agregar front matter a `index.html`, cualquier `{{`/`{%` futuro en template literals se interpretaría como Liquid. Hoy hay 0; el test de la Tarea 1 lo fija.
2. **Volver de una sesión guardada (`localStorage es_wizard`) con datos del JSON:** las claves de verticales y de preguntas deben ser idénticas a las actuales, o se pierde el progreso. Test de forma en la Tarea 1.
3. **`?vertical=descuentos` desde una nota:** la preselección (`index.html:1258`) depende de `PREGUNTAS[verticalQS]`; tras mover los datos debe seguir funcionando. Verificación con Playwright en la Tarea 1.
4. **Evento antes de que cargue gtag.js** (dictamen completado en <3 s sin scroll): debe quedar en `dataLayer` y reportarse como `queued`, no perderse. Test en la Tarea 3.
5. **Notas que heredan tokens:** `post.html` y `notas.md` usan `var(--serif)`; la unión de tokens de la Tarea 5 debe conservarla. Verificación de build en la Tarea 5.

---

### Task 1: Datos del wizard a `_data/wizard.json` (ISS-06)

**Files:**
- Create: `_data/wizard.json`
- Modify: `index.html` (front matter vacío en línea 1; reemplazo de `const PREGUNTAS`, `NORMAS`, `ETIQUETAS`, líneas 697–823)
- Test: `tests/wizard-data.test.cjs`

**Interfaces:**
- Produces: `_data/wizard.json` con forma `{ "preguntas": {<vertical>: {titulo, qs:[{id,t,...}]}}, "normas": {base:[], descuentos:[]}, "etiquetas": {<vertical>: {sheet,corto,largo}} }`, verticales `ahorro|banco|fintech|debito|descuentos`. En `index.html`: `const WIZARD = {{ site.data.wizard | jsonify }}; const PREGUNTAS = WIZARD.preguntas, NORMAS = WIZARD.normas, ETIQUETAS = WIZARD.etiquetas;`

- [ ] **Step 1: Escribir el test de forma**

```js
const data = require('../_data/wizard.json');
const V = ['ahorro','banco','fintech','debito','descuentos'];
test('verticales idénticas en preguntas y etiquetas', () => {
  assert.deepEqual(Object.keys(data.preguntas).sort(), [...V].sort());
  assert.deepEqual(Object.keys(data.etiquetas).sort(), [...V].sort());
});
test('cada vertical pregunta consumo, problema, prueba y monto', () => {
  for (const v of V) assert.deepEqual(data.preguntas[v].qs.map(q => q.id).sort(), ['consumo','monto','problema','prueba']);
});
test('normas base y descuentos no vacías', () => {
  assert.ok(data.normas.base.length >= 5 && data.normas.descuentos.length >= 5);
});
test('index.html no contiene Liquid fuera del volcado de datos e includes', () => {
  const html = fs.readFileSync('index.html','utf8').replace(/^---\n---\n/,'');
  const liquid = html.match(/\{\{[^}]*\}\}|\{%[^%]*%\}/g) || [];
  assert.ok(liquid.every(t => /site\.data\.wizard|include /.test(t)), liquid.join(' '));
});
```

- [ ] **Step 2: Correr y ver que falla** — `node --test tests/wizard-data.test.cjs` → FAIL (`Cannot find module '../_data/wizard.json'`).
- [ ] **Step 3: Generar `_data/wizard.json`** evaluando los tres objetos actuales con Node (`vm`) y serializándolos con `JSON.stringify(obj, null, 2)`, para no transcribir a mano el contenido jurídico. Reemplazar las líneas 697–823 por el volcado de la sección Interfaces y anteponer `---\n---\n` a `index.html`.
- [ ] **Step 4: Correr tests** — `node --test tests/` → PASS.
- [ ] **Step 5: Build y verificación funcional** — `bundle install && bundle exec jekyll build`; luego, con `npx http-server _site -p 4000` (o `python3 -m http.server -d _site 4000`), un script Playwright que: abre `/?vertical=descuentos` y verifica que el paso 2 muestra "Tus descuentos sobre el sueldo"; abre `/`, elige "ahorro", responde, recarga y verifica que el progreso se conserva. Esperado: ambos OK, cero errores en consola.
- [ ] **Step 6: Commit** — `git add _data/wizard.json index.html tests/wizard-data.test.cjs && git commit -m "refactor(wizard): datos del evaluador a _data/wizard.json (ISS-06)"`

### Task 2: `clasificar` como módulo puro con tests (ISS-07)

**Files:**
- Create: `_includes/wizard-logic.js`
- Modify: `index.html` (borrar `function clasificar()` en ~947; llamada en ~1048)
- Test: `tests/wizard-logic.test.cjs`

**Interfaces:**
- Consumes: front matter de `index.html` (Tarea 1).
- Produces: `clasificar(respuestas: {consumo?,problema?,prueba?,monto?: number}) -> {nivel: 'VERDE'|'AMARILLO'|'ROJO', motivo?: string}`; UMD como `assets/contact-submit.js`, global `WizardLogic`. En la landing: `{% include wizard-logic.js %}` al inicio del `<script>` de la línea 655 y `const resultado = WizardLogic.clasificar(respuestas);`.

- [ ] **Step 1: Escribir los tests** (`const { clasificar } = require('../_includes/wizard-logic.js')`)

| Test | Entrada | Esperado |
|---|---|---|
| `consumo 0 da ROJO con motivo de Ley 24.240` | `{consumo:0,problema:2,prueba:2,monto:2}` | `nivel 'ROJO'`, `motivo` contiene `'Ley 24.240'` |
| `consumo 0 prevalece sobre prueba 0` | `{consumo:0,prueba:0}` | `'ROJO'` |
| `prueba 0 fuerza AMARILLO con motivo` | `{consumo:2,problema:2,prueba:0,monto:2}` | `'AMARILLO'`, `motivo` contiene `'documentación'` |
| `total 6 es VERDE` | `{consumo:1,problema:2,prueba:1,monto:2}` | `{nivel:'VERDE'}` sin `motivo` |
| `total 5 es AMARILLO` | `{consumo:1,problema:2,prueba:1,monto:1}` | `{nivel:'AMARILLO'}` |
| `total 4 es AMARILLO` | `{consumo:1,problema:1,prueba:1,monto:1}` | `{nivel:'AMARILLO'}` |
| `total 3 es ROJO` | `{consumo:1,problema:0,prueba:1,monto:1}` | `{nivel:'ROJO'}` |
| `respuestas faltantes cuentan 0` | `{consumo:1,prueba:1}` | `{nivel:'ROJO'}` |

- [ ] **Step 2: Correr y ver que falla** — `node --test tests/wizard-logic.test.cjs` → FAIL (módulo inexistente).
- [ ] **Step 3: Implementar** `_includes/wizard-logic.js` moviendo el cuerpo actual de `index.html:947-958` con `respuestas` como parámetro; textos de `motivo` sin cambios. Cablear la landing según Interfaces.
- [ ] **Step 4: Correr tests** — `node --test tests/` → PASS.
- [ ] **Step 5: Verificación** — build + Playwright: completar un caso que dé VERDE y verificar que se muestra el dictamen.
- [ ] **Step 6: Commit** — `git commit -m "test(wizard): clasificar como módulo puro con suite node (ISS-07)" -- _includes/wizard-logic.js index.html tests/wizard-logic.test.cjs`

### Task 3: Consola de GA4 honesta y diagnóstico reescrito (ISS-01)

**Files:**
- Modify: `assets/cta-measurement.js` (`samudioTrack`, líneas 15–33)
- Modify: `index.html` (`gv`, ~681–690)
- Modify: `GA4_DIAGNOSTIC.md`
- Test: `tests/cta-measurement.test.cjs`

**Interfaces:**
- Produces: `window.samudioTrack(event, params) -> 'preview' | 'queued' | 'sent'`. `preview`: dominio que no es producción (se guarda en `samudioPreviewEvents`). `queued`: producción, `window.google_tag_manager` ausente (gtag.js no cargó aún o está bloqueado; el evento queda en `dataLayer`). `sent`: producción con `google_tag_manager` presente. `gv()` imprime con `?debug_ga4=1`: `[GA4] <event>: <status>`.

- [ ] **Step 1: Escribir los tests**, cargando el archivo con `vm.runInNewContext` sobre un contexto falso (`window`, `document` con `addEventListener`/`querySelectorAll` vacíos, `location.hostname`, `sessionStorage`, `navigator`, sin `IntersectionObserver`):
  - `fuera de producción devuelve preview y no llama a gtag` (hostname `drejsamudio-hue.github.io`): retorno `'preview'`; `samudioPreviewEvents.length === 1`; espía de gtag sin llamadas.
  - `en producción sin gtag.js cargado devuelve queued` (hostname `consumidormisiones.com.ar`): retorno `'queued'`; gtag stub llamado una vez con `('event','dictamen_view',{vertical:'ahorro',nivel:'VERDE'})`.
  - `en producción con gtag.js cargado devuelve sent`: con `window.google_tag_manager = {}`, retorno `'sent'`.
  - `no deja pasar parámetros fuera de la lista blanca`: `params` con `nombre:'X'` → el objeto enviado no tiene `nombre`.
- [ ] **Step 2: Correr y ver que falla** — `node --test tests/cta-measurement.test.cjs` → FAIL (retorno `undefined`).
- [ ] **Step 3: Implementar** los retornos en `samudioTrack` y el log en `gv()` según Interfaces. Reescribir `GA4_DIAGNOSTIC.md`: probar **solo** en `https://consumidormisiones.com.ar/?debug_ga4=1`; leer el estado en consola; `queued` persistente = bloqueador o gtag.js sin cargar; `sent` y ausencia en Tiempo real = revisar el panel de GA4 (stream, filtros de IP, eventos clave). Agregar sección "Configuración del panel" con: marcar `dictamen_view` y `whatsapp_click` como eventos clave y registrar `vertical`, `nivel`, `cta_id` como dimensiones personalizadas de evento.
- [ ] **Step 4: Correr tests** — `node --test tests/` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "fix(ga4): la consola informa preview/queued/sent y el diagnóstico apunta a producción (ISS-01)" -- assets/cta-measurement.js index.html GA4_DIAGNOSTIC.md tests/cta-measurement.test.cjs`
- [ ] **Step 6 (humano, tras el despliegue):** completar una evaluación y tocar WhatsApp en producción; confirmar ambos eventos en Tiempo real. Este es el criterio de aceptación original del ISS-01.

### Task 4: Contraste del placeholder (ISS-04)

**Files:**
- Modify: `index.html:260` (`input::placeholder{color:#766B5A}`)
- Test: `tests/contrast.test.cjs`

- [ ] **Step 1: Test** `placeholder supera 4,5:1 sobre --nieve y sobre #fff`: lee `index.html`, extrae el color de `input::placeholder` con regex, calcula contraste WCAG 2.x (luminancia relativa) contra `#FEFCF8` y `#FFFFFF`; asserts `>= 4.5` en ambos.
- [ ] **Step 2: Correr** → FAIL (2,31).
- [ ] **Step 3: Cambiar** el color a `#766B5A`.
- [ ] **Step 4: Correr** `node --test tests/` → PASS (5,10 y 5,22).
- [ ] **Step 5: Commit** — `git commit -m "fix(a11y): placeholder del formulario a 5,1:1 (ISS-04)" -- index.html tests/contrast.test.cjs`

### Task 5: Tokens y bootstrap de GA4 compartidos (ISS-05)

**Files:**
- Create: `_includes/tokens.css`, `_includes/ga4-bootstrap.html`
- Modify: `index.html` (bloque `:root` ~98–112 y bootstrap 30–55), `_layouts/default.html` (`:root` 64–75 y bootstrap 11–31), `DESIGN.md` (líneas 3–4)
- Test: `tests/shared-includes.test.cjs`

**Interfaces:**
- Produces: `_includes/tokens.css` = `:root{…}` con la **unión** de ambos bloques actuales (incluye `--display` y `--serif`, `--verde`, `--amarillo`, `--rojo`, `--sombra-alta`). `_includes/ga4-bootstrap.html` = el `<script>` de `index.html:32-55` (scroll/pointerdown/3 s, `window._gtagLoaded`). Uso: `{% include tokens.css %}` dentro de cada `<style>`, `{% include ga4-bootstrap.html %}` en cada `<head>`.

- [ ] **Step 1: Tests**: `ninguna página declara :root a mano` (`index.html` y `_layouts/default.html` no contienen `:root{`); `ambas páginas incluyen tokens y bootstrap` (contienen los dos `{% include … %}`); `tokens.css define todas las variables usadas` (toda `var(--x)` de `index.html`, `_layouts/*.html`, `notas.md`, `quien-soy.md`, `privacidad.md`, `404.html` está declarada en `_includes/tokens.css`).
- [ ] **Step 2: Correr** → FAIL.
- [ ] **Step 3: Crear los includes y reemplazar** los bloques en ambas páginas. Actualizar `DESIGN.md`: la fuente única es `_includes/tokens.css`.
- [ ] **Step 4: Correr** `node --test tests/` → PASS.
- [ ] **Step 5: Build y comparación visual** — `bundle exec jekyll build`; capturas Playwright (deviceScaleFactor 1, 390×844 y 1280×800) de `/`, `/notas/` y una nota, antes (desde `main`) y después; diferencia de píxeles nula salvo el placeholder.
- [ ] **Step 6: Commit** — `git commit -m "refactor: tokens y bootstrap GA4 en includes compartidos (ISS-05)" -- _includes/tokens.css _includes/ga4-bootstrap.html index.html _layouts/default.html DESIGN.md tests/shared-includes.test.cjs`

### Task 6: Estilos repetidos de las tarjetas (ISS-09)

**Files:**
- Modify: `index.html` (5 `span.go` en 469–509; regla nueva en el `<style>`)
- Test: añadir a `tests/shared-includes.test.cjs`

- [ ] **Step 1: Test** `las tarjetas no repiten style en span.go`: `index.html` no matchea `/class="go" style=/`.
- [ ] **Step 2: Correr** → FAIL.
- [ ] **Step 3: Mover** `display:flex;align-items:center;gap:5px;font-size:13px;font-weight:600;white-space:nowrap` a `.vbtn .go{…}` y quitar los 5 atributos. Los `style` del bloque de la línea 621–635 quedan fuera (no se repiten; no hay criterio para tocarlos).
- [ ] **Step 4: Correr tests y repetir la comparación visual** de la Tarea 5 → sin diferencias.
- [ ] **Step 5: Commit** — `git commit -m "refactor(css): estilo de .go en una sola regla (ISS-09)" -- index.html tests/shared-includes.test.cjs`

### Task 7: `last_modified_at` en las notas (ISS-10, parte técnica)

**Files:**
- Modify: `_posts/*.md` (15 notas), `_layouts/post.html:52`
- Test: `tests/posts-frontmatter.test.cjs`

**Interfaces:**
- Produces: campo `last_modified_at: YYYY-MM-DD HH:MM:SS -0300` en cada nota; `post.html` muestra "Actualizado dd/mm/aaaa" con `itemprop="dateModified"` cuando difiere de `date`.

- [ ] **Step 1: Test** `cada nota declara last_modified_at no anterior a date`: parsea el front matter de cada `_posts/*.md` con regex, assert de presencia y `last_modified_at >= date`.
- [ ] **Step 2: Correr** → FAIL (0/15).
- [ ] **Step 3: Completar el campo** con la fecha del último commit que tocó cada archivo: `git log -1 --format=%ci -- <archivo>`. Agregar la línea "Actualizado" en `post.html`.
- [ ] **Step 4: Correr tests; build** y verificar que `_site/sitemap.xml` muestra lastmod distintos y que el JSON-LD de una nota trae `dateModified`.
- [ ] **Step 5: Commit** — `git commit -m "feat(seo): last_modified_at real en las notas (ISS-10)" -- _posts _layouts/post.html tests/posts-frontmatter.test.cjs`

### Task 8: Escalas de texto (ISS-08) — en espera de decisión

Sin implementación hasta que el consejo de diseño decida entre **(a)** control visible y persistente (`localStorage es_escala`, valores `normal|grande|mayor`) o **(b)** retirar el CSS de `index.html:383-408`. Cuando se decida, se agrega aquí como tarea con su test (por (a): el control existe y cambia `html[data-escala]`; por (b): `index.html` no contiene `data-escala`).

---

## Fuera de este plan

- Notas nuevas: descuentos sobre el sueldo (ISS-02), segunda fintech (ISS-03), segunda de débito duplicado; redacción de `faq` para las 15 notas (ISS-10, parte de contenido).
- Configuración del panel de GA4 (documentada en la Tarea 3, ejecutada por el titular de la cuenta).
- Rutina mensual de Core Web Vitals (ISS-11).
