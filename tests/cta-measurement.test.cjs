const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const src = fs.readFileSync(path.join(__dirname, '..', 'assets', 'cta-measurement.js'), 'utf8');

function cargar(hostname, extra = {}) {
  const llamadas = [];
  const store = {};
  const window = {
    gtag: (...args) => llamadas.push(args),
    ...extra
  };
  const ctx = {
    window,
    location: { hostname },
    navigator: { userAgent: 'test' },
    sessionStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = String(v); } },
    document: { addEventListener() {}, querySelectorAll: () => [], body: {} },
    MutationObserver: function () { this.observe = () => {}; }
  };
  vm.runInNewContext(src, ctx);
  return { window, llamadas };
}

test('fuera de producción devuelve preview y no llama a gtag', () => {
  const { window, llamadas } = cargar('drejsamudio-hue.github.io');
  assert.equal(window.samudioTrack('dictamen_view', { vertical: 'ahorro', nivel: 'VERDE' }), 'preview');
  assert.equal(window.samudioPreviewEvents.length, 1);
  assert.equal(llamadas.length, 0);
});

test('en producción sin gtag.js cargado devuelve queued', () => {
  const { window, llamadas } = cargar('consumidormisiones.com.ar');
  assert.equal(window.samudioTrack('dictamen_view', { vertical: 'ahorro', nivel: 'VERDE' }), 'queued');
  // Los objetos vienen de otro contexto vm: se comparan por su forma serializada.
  assert.equal(JSON.stringify(llamadas), JSON.stringify([['event', 'dictamen_view', { vertical: 'ahorro', nivel: 'VERDE' }]]));
});

test('en producción con gtag.js cargado devuelve sent', () => {
  const { window } = cargar('www.consumidormisiones.com.ar', { google_tag_manager: {} });
  assert.equal(window.samudioTrack('whatsapp_click', { cta_id: 'resultado_whatsapp' }), 'sent');
});

test('sin función gtag devuelve none', () => {
  const { window } = cargar('consumidormisiones.com.ar', { gtag: undefined });
  assert.equal(window.samudioTrack('dictamen_view', {}), 'none');
});

test('no deja pasar parámetros fuera de la lista blanca', () => {
  const { window, llamadas } = cargar('consumidormisiones.com.ar');
  window.samudioTrack('dictamen_view', { vertical: 'ahorro', nombre: 'X' });
  assert.equal('nombre' in llamadas[0][2], false);
});
