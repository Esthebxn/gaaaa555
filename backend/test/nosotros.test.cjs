const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const express = require('express');

test('Nosotros enlaza los valores y usa columnas permitidas', async (t) => {
  const calls = [];
  global.db = {
    query(_sql, callback) {
      const columns = ['banner_imagen', 'equipo_imagen', 'historia_imagen', 'mision_imagen', 'vision_imagen'];
      callback(null, columns.map(Field => ({ Field })));
    },
    execute(statement, values, callback) {
      calls.push({ statement, values });
      callback(null, { insertId: 7, affectedRows: 1 });
    }
  };
  t.after(() => { delete global.db; });

  const app = express();
  app.use(express.json());
  app.use('/nosotros', require('../routes/nosotros'));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port + '/nosotros';
  const titulo = "Canal de O'Brien";
  const headers = { 'Content-Type': 'application/json' };
  const created = await fetch(base, {
    method: 'POST', headers, body: JSON.stringify({ titulo, otroCampo: 'ignorado' })
  });
  assert.equal(created.status, 201);
  assert.equal((await created.json()).id, 7);
  assert.deepEqual(calls[0], {
    statement: { sql: 'INSERT INTO nosotros (titulo) VALUES (?)', timeout: 12000 },
    values: [titulo]
  });

  const updated = await fetch(base + '/7', {
    method: 'PUT', headers, body: JSON.stringify({ titulo, descripcion: null })
  });
  assert.equal(updated.status, 200);
  assert.deepEqual(calls[1], {
    statement: { sql: 'UPDATE nosotros SET titulo = ?, descripcion = ? WHERE id = ?', timeout: 12000 },
    values: [titulo, null, '7']
  });

  const rejected = await fetch(base, {
    method: 'POST', headers, body: JSON.stringify({ titulo: { texto: 'Canal' } })
  });
  assert.equal(rejected.status, 400);
  assert.equal(calls.length, 2);
});
