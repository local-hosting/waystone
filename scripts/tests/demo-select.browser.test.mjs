import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import test from 'node:test';
import { chromium } from 'playwright';

const port = 4177;
const baseUrl = `http://127.0.0.1:${port}/`;
const initialUrl = `${baseUrl}?provider=open-maps&demo=mcp-chat`;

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

    const modes = await page.locator('#ws-demo-select option').evaluateAll((options) =>
      options.map((option) => option.value),
    );
    assert.deepEqual(modes, [
      'mcp-chat',
      'overview',
      'scrolling',
      'standalone',
      'fit-bounds',
      'selection',
      'layers',
      'facets',
      'popup',
      'h3-viewport',
      'h3-coverage',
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
      } else if (value === 'h3-viewport' || value === 'h3-coverage') {
        assert.ok(state.specialChildren.includes('ws-isochrone'));
      } else if (value === 'static') {
        assert.equal(state.interactive, false);
      }
    }

    await page.goto(`${baseUrl}?provider=protomaps&demo=h3-coverage`);
    await page.waitForSelector('#ws-demo-select');
    await page.waitForFunction(() =>
      Boolean(document.querySelector('#ws-map-workspace-map')?.getMap?.()),
    );
    await page.waitForTimeout(100);
    assert.equal(await page.inputValue('#ws-demo-select'), 'h3-coverage');
    assert.equal(
      await page.locator('#ws-provider-tabs [data-provider="protomaps"]').getAttribute('class'),
      'active',
    );
  } finally {
    await browser?.close();
    server.kill('SIGTERM');
  }
});
