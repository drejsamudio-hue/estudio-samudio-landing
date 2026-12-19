const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const leer = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const PAGINAS = ['index.html', '_layouts/default.html'];

test('ninguna página redeclara la paleta a mano', () => {
  // Los ajustes puntuales en media queries (p. ej. --margen) siguen permitidos.
  for (const f of PAGINAS) assert.doesNotMatch(leer(f), /--papel:/, f);
});

test('ambas páginas incluyen tokens y bootstrap de GA4', () => {
  for (const f of PAGINAS) {
    assert.match(leer(f), /\{% include tokens\.css %\}/, f);
    assert.match(leer(f), /\{% include ga4-bootstrap\.html( on_load=true)? %\}/, f);
  }
});

test('las notas cargan gtag.js también en window load', () => {
  assert.match(leer('_layouts/default.html'), /\{% include ga4-bootstrap\.html on_load=true %\}/);
  assert.match(leer('_includes/ga4-bootstrap.html'), /if include\.on_load[\s\S]*addEventListener\('load', loadGtag/);
});

test('tokens.css define todas las variables usadas', () => {
  const tokens = leer('_includes/tokens.css');
  const declaradas = new Set([...tokens.matchAll(/--([a-z0-9-]+):/g)].map(m => m[1]));
  const archivos = ['index.html', '_layouts/default.html', '_layouts/post.html', 'notas.md', 'quien-soy.md', 'privacidad.md', '404.html'];
  for (const f of archivos) {
    for (const [, v] of leer(f).matchAll(/var\(--([a-z0-9-]+)/g)) {
      assert.ok(declaradas.has(v), `${f}: --${v} no está en _includes/tokens.css`);
    }
  }
});

test('las tarjetas no repiten style en span.go', () => {
  assert.doesNotMatch(leer('index.html'), /class="go" style=/);
});

test('la landing no declara escalas propias', () => {
  assert.doesNotMatch(leer('index.html'), /data-escala/);
});
