const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const { chromium } = require('playwright');

test('el acceso al CMS tiene un campo etiquetado y permite reintentar', async (t) => {
  const { preview } = await import('../mysql_cms/node_modules/vite/dist/node/index.js');
  const server = await preview({
    root: path.resolve(__dirname, '../mysql_cms'),
    preview: { host: '127.0.0.1', port: 0 }
  });
  t.after(() => server.close());

  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.route('**/*', route => new URL(route.request().url()).port === String(server.httpServer.address().port)
    ? route.continue() : route.abort());

  let requestCount = 0;
  let respondToFirst;
  const waitForFirst = new Promise(resolve => { respondToFirst = resolve; });
  await page.route('**/api/auth/login', async route => {
    requestCount += 1;
    if (requestCount === 1) {
      await waitForFirst;
      return route.fulfill({ status: 503, json: { error: 'Servicio temporalmente no disponible' } });
    }
    const payload = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 60 })).toString('base64url');
    return route.fulfill({ status: 200, json: { token: 'test.' + payload + '.mock' } });
  });

  const response = await page.goto('http://127.0.0.1:' + server.httpServer.address().port);
  assert.equal(response.status(), 200);
  const username = page.getByRole('textbox', { name: 'Usuario', exact: true });
  await username.fill('prueba');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  const pending = page.getByRole('button', { name: /Verificando/ });
  try {
    assert.ok(await pending.isDisabled());
    await username.press('Enter');
  } finally {
    respondToFirst();
  }
  await page.getByRole('alert').filter({ hasText: 'Servicio temporalmente no disponible' }).waitFor();
  assert.equal(requestCount, 1);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.getByText(/Cerrar sesi/).waitFor();
  assert.equal(requestCount, 2);
  await page.getByText(/Cerrar sesi/).click();
  await username.waitFor();
});
