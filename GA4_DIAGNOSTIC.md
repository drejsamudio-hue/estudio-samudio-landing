# Diagnóstico GA4 — conversiones `dictamen_view` y `whatsapp_click`

## Antes de empezar: dónde probar

La medición **solo existe en producción**: `https://consumidormisiones.com.ar` (o `www.`).
En cualquier otro dominio (GitHub Pages, `localhost`, vistas previas) los eventos se guardan en
`window.samudioPreviewEvents` y **nunca** se envían a Google. Tampoco se mide a navegadores
automatizados (Lighthouse, robots). Probar en otro dominio da siempre "no llega", por diseño.

## 1. Ver qué pasa con cada evento

1. Abrir `https://consumidormisiones.com.ar/?debug_ga4=1` en Chrome, sin bloqueadores de anuncios.
2. F12 → **Console**.
3. Completar la evaluación y tocar **Consultar mi caso por WhatsApp**.
4. Leer el estado que imprime cada evento del evaluador:

| Consola | Significa | Qué hacer |
|---|---|---|
| `[GA4] dictamen_view: sent` | Entregado a gtag.js ya cargado | Seguir con el paso 2 |
| `[GA4] dictamen_view: queued` | Quedó en `dataLayer`: gtag.js todavía no cargó o está bloqueado | El estado se calcula al disparar el evento y no se actualiza. Escribir `typeof google_tag_manager` en la consola: si da `"undefined"` tras unos segundos, hay un bloqueador o gtag.js no cargó (pestaña **Network**, `gtag/js?id=G-LTD1RWM91T`) |
| `[GA4] dictamen_view: preview` | No estás en el dominio de producción | Abrir la URL del paso 1 |

`whatsapp_click` no pasa por esa línea de consola: lo genera `assets/cta-measurement.js` al tocar
cualquier enlace con `data-destination="whatsapp"`. Para verlo: pestaña **Network**, filtrar por
`collect`, y buscar `en=whatsapp_click`.

## 2. Confirmar en GA4

- **Informes → Tiempo real**: ambos eventos deben aparecer en menos de un minuto.
- Si la consola dice `sent` y Tiempo real no los muestra: revisar que el flujo de datos web sea el de
  **Measurement ID `G-LTD1RWM91T`** y que no haya filtros de tráfico interno excluyendo tu IP
  (Admin → Flujos de datos → Configurar etiqueta → Definir tráfico interno).

## 3. Configuración del panel (una sola vez)

1. **Admin → Eventos**: marcar `dictamen_view` y `whatsapp_click` como **eventos clave**.
2. **Admin → Definiciones personalizadas → Crear dimensión personalizada** (alcance: evento):
   `vertical`, `nivel`, `cta_id`. Sin esto, los parámetros llegan pero no se pueden usar en informes.

## Criterio de cierre

Tras completar una evaluación y tocar WhatsApp en producción, ambos eventos aparecen en Tiempo real.
