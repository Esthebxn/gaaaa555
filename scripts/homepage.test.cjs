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
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port);
  await page.getByRole('button', { name: 'Abrir chat' }).click({ timeout: 10000 });
  await page.locator('textarea, input[type="text"]').first().waitFor({ timeout: 10000 });
  assert.equal(await page.locator('html').getAttribute('lang'), 'es');
  assert.ok(await page.getByRole('link', { name: 'Inicio', exact: true }).count());
});
