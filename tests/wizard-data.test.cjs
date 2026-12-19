const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.join(__dirname, '..');
const V = ['ahorro', 'banco', 'fintech', 'debito', 'descuentos'];

test('verticales idénticas en preguntas y etiquetas', () => {
  const data = require('../_data/wizard.json');
  assert.deepEqual(Object.keys(data.preguntas).sort(), [...V].sort());
  assert.deepEqual(Object.keys(data.etiquetas).sort(), [...V].sort());
});

test('cada vertical pregunta consumo, problema, prueba y monto', () => {
  const data = require('../_data/wizard.json');
  for (const v of V) {
    assert.deepEqual(data.preguntas[v].qs.map(q => q.id).sort(), ['consumo', 'monto', 'problema', 'prueba']);
  }
});

test('normas base y descuentos no vacías', () => {
  const data = require('../_data/wizard.json');
  assert.ok(data.normas.base.length >= 5 && data.normas.descuentos.length >= 5);
});

test('index.html no contiene Liquid fuera del volcado de datos e includes', () => {
  const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8').replace(/^---\n---\n/, '');
  const liquid = html.match(/\{\{[^}]*\}\}|\{%[^%]*%\}/g) || [];
  assert.ok(liquid.every(t => /site\.data\.wizard|include /.test(t)), liquid.join(' '));
});
