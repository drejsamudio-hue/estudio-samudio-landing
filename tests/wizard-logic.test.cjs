const test = require('node:test');
const assert = require('node:assert/strict');
const { clasificar } = require('../_includes/wizard-logic.js');

test('consumo 0 da ROJO con motivo de Ley 24.240', () => {
  const r = clasificar({ consumo: 0, problema: 2, prueba: 2, monto: 2 });
  assert.equal(r.nivel, 'ROJO');
  assert.match(r.motivo, /Ley 24\.240/);
});

test('consumo 0 prevalece sobre prueba 0', () => {
  assert.equal(clasificar({ consumo: 0, prueba: 0 }).nivel, 'ROJO');
});

test('prueba 0 fuerza AMARILLO con motivo', () => {
  const r = clasificar({ consumo: 2, problema: 2, prueba: 0, monto: 2 });
  assert.equal(r.nivel, 'AMARILLO');
  assert.match(r.motivo, /documentación/);
});

test('total 6 es VERDE', () => {
  assert.deepEqual(clasificar({ consumo: 1, problema: 2, prueba: 1, monto: 2 }), { nivel: 'VERDE' });
});

test('total 5 es AMARILLO', () => {
  assert.deepEqual(clasificar({ consumo: 1, problema: 2, prueba: 1, monto: 1 }), { nivel: 'AMARILLO' });
});

test('total 4 es AMARILLO', () => {
  assert.deepEqual(clasificar({ consumo: 1, problema: 1, prueba: 1, monto: 1 }), { nivel: 'AMARILLO' });
});

test('total 3 es ROJO', () => {
  assert.deepEqual(clasificar({ consumo: 1, problema: 0, prueba: 1, monto: 1 }), { nivel: 'ROJO' });
});

test('respuestas faltantes cuentan 0', () => {
  assert.deepEqual(clasificar({ consumo: 1, prueba: 1 }), { nivel: 'ROJO' });
});
