const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const { chromium } = require('playwright');

test('la portada muestra la navegacion y abre el chat', async (t) => {
  const { preview } = await import('../Zoomtv2.0respaldo/node_modules/vite/dist/node/index.js');
  const server = await preview({
    root: path.resolve(__dirname, '../Zoomtv2.0respaldo'),
    preview: { host: '127.0.0.1', port: 0 }
  });
  t.after(() => server.close());

  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    return url.hostname === '127.0.0.1' ? route.continue() : route.abort();
  });
  const base = 'http://127.0.0.1:' + server.httpServer.address().port;
  assert.equal((await page.goto(base)).status(), 200);
  await page.getByRole('button', { name: 'Abrir chat' }).click({ timeout: 10000 });
  await page.locator('textarea, input[type="text"]').first().waitFor({ timeout: 10000 });
  assert.equal(await page.locator('html').getAttribute('lang'), 'es');
  assert.ok(await page.getByRole('link', { name: 'Inicio', exact: true }).count());

  let requests = 0;
  await page.route(/\/api\/anunciantes(?:\?.*)?$/, async route => {
    requests += 1;
    await route.fulfill({
      status: requests === 1 ? 503 : 200,
      json: requests === 1 ? { error: 'Servicio no disponible' } : []
    });
  });
  await page.goto(base + '/anunciantes');
  await page.getByRole('alert').filter({ hasText: 'No se pudieron cargar los anunciantes.' }).waitFor();
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await page.getByRole('heading', { name: 'ANUNCIANTES' }).waitFor();
  assert.equal(requests, 2);
});
