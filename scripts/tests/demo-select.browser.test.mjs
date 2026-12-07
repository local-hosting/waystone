import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import test from 'node:test';
import { chromium } from 'playwright';

const port = 4177;
const baseUrl = `http://127.0.0.1:${port}/`;
const initialUrl = `${baseUrl}?provider=open-maps&demo=overview`;

async function waitForServer(process, url, timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (process.exitCode !== null) {
      throw new Error(`Demo server exited with code ${process.exitCode}`);
    }
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Timed out waiting for demo server at ${url}`);
}

test('demo menu switches abstract demo modes independently of provider selection', { timeout: 60_000 }, async () => {
  const server = spawn(
    './node_modules/.bin/vite',
    ['--config', 'vite.demo.config.js', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    { cwd: process.cwd(), stdio: 'ignore' },
  );

  let browser;
  try {
    await waitForServer(server, initialUrl);
    browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(initialUrl);
    await page.waitForSelector('#ws-demo-select');
    await page.waitForFunction(() =>
      Boolean(document.querySelector('#ws-map-workspace-map')?.getMap?.()),
    );

    await page.goto(`${baseUrl}?provider=open-maps&demo=overview#map=9.6/48.20253/-86.78444/32.4/9.6`);
    await page.waitForTimeout(200);
    assert.notEqual(await page.inputValue('#ws-map-geohash-outer'), '');

    const modes = await page.locator('#ws-demo-select option').evaluateAll((options) =>
      options.map((option) => option.value),
    );
    assert.deepEqual(modes, [
      'overview',
      'scrolling',
      'standalone',
      'fit-bounds',
      'selection',
      'layers',
      'facets',
      'popup',
      'static',
    ]);

    for (const value of modes) {
      await page.selectOption('#ws-demo-select', value);
      await page.waitForTimeout(100);

      const state = await page.evaluate(() => ({
        selected: document.querySelector('#ws-demo-select')?.value,
        title: document.querySelector('#ws-demo-title')?.textContent,
        urlDemo: new URL(location.href).searchParams.get('demo'),
        urlProvider: new URL(location.href).searchParams.get('provider'),
        interactive: document.querySelector('#ws-map-workspace-map')?.hasAttribute('interactive'),
        specialChildren: Array.from(
          document.querySelector('#ws-map-workspace-map')?.children ?? [],
        ).map((element) => element.tagName.toLowerCase()),
      }));

      assert.equal(state.selected, value);
      assert.equal(state.urlDemo, value);
      assert.equal(state.urlProvider, 'open-maps');
      assert.ok(state.title);

      if (value === 'selection') {
        assert.ok(state.specialChildren.includes('ws-point'));
      } else if (value === 'popup') {
        assert.ok(state.specialChildren.includes('ws-popup'));
      } else if (value === 'static') {
        assert.equal(state.interactive, false);
      }
    }

    await page.goto(`${baseUrl}?provider=protomaps&demo=overview`);
    await page.waitForSelector('#ws-demo-select');
    await page.waitForFunction(() =>
      Boolean(document.querySelector('#ws-map-workspace-map')?.getMap?.()),
    );
    await page.waitForTimeout(100);
    assert.equal(await page.inputValue('#ws-demo-select'), 'overview');
    assert.equal(
      await page.locator('#ws-provider-tabs [data-provider="protomaps"]').getAttribute('class'),
      'active',
    );
  } finally {
    await browser?.close();
    server.kill('SIGTERM');
  }
});
