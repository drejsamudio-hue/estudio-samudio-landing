# Backlog técnico del Anexo A — diseño corto

**Fecha:** 2026-12-19 · **Origen:** revisión del Anexo A (ISS-01 a ISS-11) contra `main` @ 131a2d9.

## Intención

Convertir los hallazgos del informe en trabajo ejecutable, con las correcciones de la revisión:
primero hay que poder **medir conversiones con certeza**; después, bajar el riesgo de mantenimiento
de la landing sin cambiar nada visible.

## Alcance de este diseño (pistas de código)

| Issue | Qué se hace | Corrección respecto del anexo |
|---|---|---|
| ISS-01 | `gv()` informa en consola si el evento se **envió**, quedó **en cola de vista previa** o **no hay gtag cargado**; `GA4_DIAGNOSTIC.md` se reescribe para probar en producción | La consola actual imprime "disparado" aunque nada salga; el checklist apunta a `github.io`, donde la medición está bloqueada por diseño |
| ISS-04 | Se quita el placeholder; el ejemplo pasa a la ayuda `.hint` de la etiqueta (5,84:1) | Contraste real 2,31:1; un placeholder oscuro se confunde con un valor cargado (consejo de diseño) |
| ISS-08 | Retirar el CSS de escalas; criterio: la landing funciona con zoom del navegador al 200 % | Decidido por el consejo de diseño |
| ISS-07 | `clasificar(respuestas)` pasa a módulo puro `_includes/wizard-logic.js` (volcado en línea; patrón UMD de `contact-submit.js`) con suite `node:test` | Requiere extraer la función: hoy lee la global `respuestas` |
| ISS-06 | `PREGUNTAS`, `NORMAS`, `ETIQUETAS` → `_data/wizard.json`, volcados en línea con `{{ site.data.wizard \| jsonify }}` | Sin `fetch` (no sumar una petición a la landing); exige front matter vacío en `index.html` |
| ISS-05 | `_includes/tokens.css` y `_includes/ga4-bootstrap.html` compartidos por `index.html` y `_layouts/default.html`; carga diferida unificada en scroll/pointerdown/3 s | Los `:root` ya divergieron: la unión debe conservar `--serif` y `--display`, `--verde/--amarillo/--rojo`, `--sombra-alta` |
| ISS-09 | Estilo del `span.go` de las 5 tarjetas a una regla `.vbtn .go` | — |
| ISS-10 (técnico) | Campo `last_modified_at` en el front matter; `jekyll-sitemap` y `jekyll-seo-tag` ya lo leen | Ninguna nota tiene `faq` hoy; las 12:00 son 09:00 −03:00 en UTC |

## Fuera de este diseño (pistas propias)

- **Contenido** (redacción jurídica, no código): ISS-02 descuentos sobre el sueldo, ISS-03 segunda nota fintech, **nota extra para débito duplicado** (1 sola nota, omitido en el anexo), redacción de `faq` para las 15 notas.
- **Panel de GA4** (no está en el repo): marcar `dictamen_view` y `whatsapp_click` como eventos clave, registrar `vertical` y `nivel` como dimensiones personalizadas.
- **ISS-11**: rutina mensual de CrUX/Search Console, fuera del repo.

## Restricciones

- Cero cambios visibles en la landing salvo el ejemplo de Localidad, que pasa del placeholder a la etiqueta.
- Ningún dato personal a GA4 (regla vigente de `gv()` y `samudioTrack`).
- Hosting: GitHub Pages estándar (gema `github-pages`), sin plugins fuera de su lista blanca.
- Tests sin navegador, con `node --test` (Node 22), como `tests/contact-submit.test.cjs`.

## Enfoques considerados

- **Datos del wizard por `fetch` a JSON**: descartado, suma una petición y una carrera de carga en la landing.
- **Datos en un `.js` externo**: descartado por la misma razón (otra petición bloqueante o diferida).
- **`_data/wizard.json` + `jsonify` en línea** (elegido): cero peticiones extra, el JSON es legible por los tests con `require`.

## Lo que queda al implementador

Nombres internos de reglas CSS, orden exacto de los bloques en los includes, redacción de los mensajes de consola.
