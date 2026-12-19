const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function luminancia(hex) {
  const c = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contraste(a, b) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
function token(nombre) {
  const fuentes = [html];
  const inc = path.join(__dirname, '..', '_includes', 'tokens.css');
  if (fs.existsSync(inc)) fuentes.push(fs.readFileSync(inc, 'utf8'));
  for (const f of fuentes) {
    const m = f.match(new RegExp(`--${nombre}:\\s*#([0-9A-Fa-f]{6})`));
    if (m) return m[1];
  }
  throw new Error(`token --${nombre} no encontrado`);
}

test('el formulario no usa placeholders', () => {
  assert.doesNotMatch(html, /placeholder=/);
});

test('la etiqueta de Localidad trae el ejemplo', () => {
  assert.match(html, /<label class="lb" for="fLocalidad">Localidad <span class="hint">\(ej\.: Posadas, Oberá\)<\/span><\/label>/);
});

test('.hint supera 4,5:1 sobre --nieve', () => {
  assert.ok(contraste(token('tinta-45'), token('nieve')) >= 4.5);
});
