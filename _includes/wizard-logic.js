/* Clasificación del evaluador. Puro: sin DOM ni globales. Se vuelca en línea en index.html
   con un include de Jekyll y se requiere desde Node en tests/wizard-logic.test.cjs. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.WizardLogic = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  // consumo=0 → ROJO automático. prueba=0 → AMARILLO forzado. Umbrales: 6 VERDE, 4 AMARILLO.
  function clasificar(respuestas) {
    if (respuestas.consumo === 0) {
      return { nivel: 'ROJO', motivo: 'Por lo que indicás, no se trataría de una relación de consumo protegida por la Ley 24.240 (uso comercial/empresarial). Esto cambia el marco legal aplicable.' };
    }
    if (respuestas.prueba === 0) {
      return { nivel: 'AMARILLO', motivo: 'Tu caso puede tener base, pero sin documentación es difícil avanzar. El primer paso sería reunir la prueba (contrato, resúmenes, comprobantes, comunicaciones).' };
    }
    const total = (respuestas.consumo || 0) + (respuestas.problema || 0) + (respuestas.prueba || 0) + (respuestas.monto || 0);
    if (total >= 6) return { nivel: 'VERDE' };
    if (total >= 4) return { nivel: 'AMARILLO' };
    return { nivel: 'ROJO' };
  }

  return { clasificar };
});
