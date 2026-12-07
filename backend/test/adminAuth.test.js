const assert = require('node:assert/strict');
const { test } = require('node:test');
const { login } = require('../middleware/adminAuth');

test('login valida el usuario, evita cache y limita intentos fallidos', (t) => {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'local-test-secret';
  t.after(() => {
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  });

  function attempt(username) {
    const response = {
      code: 200,
      headers: {},
      set(key, value) { this.headers[key] = value; return this; },
      status(code) { this.code = code; return this; },
      json(body) { this.body = body; return this; }
    };
    login({ ip: '127.0.0.1', body: { username } }, response);
    return response;
  }

  assert.equal(attempt({ name: 'example' }).code, 400);
  for (let i = 0; i < 10; i++) assert.equal(attempt('unknown-user').code, 401);
  const blocked = attempt('unknown-user');
  assert.equal(blocked.code, 429);
  assert.equal(blocked.headers['Cache-Control'], 'no-store');
  assert.ok(Number(blocked.headers['Retry-After']) > 0);
  assert.equal(blocked.body.token, undefined);
});
