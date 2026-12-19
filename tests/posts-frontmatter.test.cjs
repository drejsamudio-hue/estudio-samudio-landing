const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dir = path.join(__dirname, '..', '_posts');
const fecha = s => new Date(s.replace(' ', 'T').replace(/ ([-+]\d{2})(\d{2})$/, '$1:$2'));

test('cada nota declara last_modified_at no anterior a date', () => {
  for (const f of fs.readdirSync(dir).filter(n => n.endsWith('.md'))) {
    const fm = fs.readFileSync(path.join(dir, f), 'utf8').match(/^---\n([\s\S]*?)\n---/)[1];
    const date = fm.match(/^date: (.+)$/m);
    const mod = fm.match(/^last_modified_at: (\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} [-+]\d{4})$/m);
    assert.ok(mod, `${f}: falta last_modified_at con formato YYYY-MM-DD HH:MM:SS -0300`);
    assert.ok(fecha(mod[1]) >= fecha(date[1]), `${f}: last_modified_at anterior a date`);
  }
});
