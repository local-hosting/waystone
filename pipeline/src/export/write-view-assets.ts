/**
 * Write geokit map preview assets into deliver/dist/_view/.
 */

import * as esbuild from 'esbuild';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { GEO_PIPELINE_ROOT } from '../repo-paths.js';
import { ensureDir } from '../fs/io.js';

const moduleDir = path.dirname(fileURLToPath(import.meta.url));

const VIEW_MAP_EXTERNALS = ['@maptiler/sdk', 'maplibre-gl', 'mapbox-gl'] as const;
const VIEW_VENDOR_DIR = 'vendor';
const VIEW_MAPTILER_VENDOR_FILE = 'maptiler-sdk.mjs';
const VIEW_MAPTILER_VENDOR_CSS = 'maptiler-sdk.css';

const FAVICON_LINK =
  '  <link rel="icon" href="/favicon.svg" type="image/svg+xml" sizes="any">\n';

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="Globe">
  <rect width="32" height="32" fill="#f6f6f6"/>
  <rect x="3" y="3" width="26" height="26" fill="none" stroke="#242424" stroke-width="1.5"/>
  <circle cx="16" cy="16" r="8" fill="none" stroke="#5a5a5a" stroke-width="1.5"/>
  <path d="M8 16h16M16 8c2.5 2.8 2.5 13.2 0 16M16 8c-2.5 2.8-2.5 13.2 0 16" fill="none" stroke="#5a5a5a" stroke-width="1.5"/>
</svg>
`;

const GLOBE_VIEW_THEME = `:root {
  color-scheme: light;
  --bg: #ffffff;
  --bg-panel: #f6f6f6;
  --bg-hover: #ececec;
  --fg: #242424;
  --fg-muted: #5a5a5a;
  --fg-dim: #8a8a8a;
  --line: #c8c8c8;
  --line-dim: #e2e2e2;
  --font-mono: ui-monospace, 'SF Mono', 'Cascadia Code', Menlo, monospace;
}

*, *::before, *::after {
  border-radius: 0;
  box-sizing: border-box;
}
`;

const BROWSE_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Cache-Control" content="no-store" />
${FAVICON_LINK}  <title>Shapes</title>
  <link rel="stylesheet" href="/_view/browse.css">
</head>
<body>
  <header class="view-header">
    <div class="view-kicker">globe</div>
    <nav id="crumb"><a href="/">/</a></nav>
    <h1 id="title" hidden></h1>
    <p id="meta"></p>
  </header>
  <div class="link-table">
    <div class="link-head" aria-hidden="true">
      <span>name</span>
      <span>path</span>
      <span>info</span>
    </div>
    <main id="links"></main>
  </div>
  <footer>
    <a id="json-link" href="/index.json">raw json</a>
  </footer>
  <script src="/_view/browse.js"></script>
</body>
</html>
`;

const BROWSE_CSS = `${GLOBE_VIEW_THEME}

html, body {
  margin: 0;
  min-height: 100%;
  background: var(--bg);
  color: var(--fg);
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 1.45;
}

body {
  max-width: 72rem;
  margin: 0 auto;
  padding: 1rem 1rem 1.5rem;
}

.view-header {
  padding: 0.65rem 0.75rem;
  border: 1px solid var(--line);
  background: var(--bg-panel);
}

.view-kicker {
  font-size: 11px;
  color: var(--fg-dim);
  margin-bottom: 0.35rem;
}

.view-kicker::before {
  content: '$ ';
  color: var(--fg-muted);
}

#crumb {
  display: none;
  flex:
  flex-wrap: wrap;
  align-items: center;
  gap: 0.2rem 0.35rem;
  font-size: 11px;
  margin-bottom: 0.35rem;
  color: var(--fg-dim);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

#crumb a {
  color: var(--fg);
  text-decoration: none;
}

#crumb a:hover {
  color: var(--fg-muted);
  text-decoration: underline;
}

#crumb .crumb-sep {
  color: var(--fg-dim);
  user-select: none;
}

#crumb [aria-current="page"] {
  color: var(--fg-muted);
}

#title {
  margin: 0;
  font-size: 13px;
  font-weight: 400;
}

#title[hidden] {
  display: none;
}

#meta {
  margin: 0.25rem 0 0;
  font-size: 11px;
  color: var(--fg-muted);
}

#title.error {
  color: var(--fg-muted);
}

.link-table {
  margin-top: 0.5rem;
  border: 1px solid var(--line);
  background: var(--bg);
}

.link-head,
.link-row {
  display: grid;
  grid-template-columns: minmax(9rem, 1.1fr) minmax(12rem, 1.4fr) minmax(6rem, 0.8fr);
  gap: 0.75rem;
  align-items: center;
  padding: 0.4rem 0.6rem;
  border-bottom: 1px solid var(--line-dim);
}

.link-head {
  font-size: 10px;
  letter-spacing: 0.06em;
  color: var(--fg-dim);
  background: var(--bg-panel);
  border-bottom: 1px solid var(--line);
}

.link-row:last-child {
  border-bottom: none;
}

.link-row:hover {
  background: var(--bg-hover);
}

.link-row a {
  color: var(--fg);
  text-decoration: none;
}

.link-row a:hover {
  text-decoration: underline;
  text-underline-offset: 2px;
}

.link-row .path {
  color: var(--fg-muted);
  font-size: 11px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.link-row .path::before {
  content: './';
  color: var(--fg-dim);
}

.link-row .note {
  justify-self: end;
  font-size: 10px;
  color: var(--fg-muted);
  border: 1px solid var(--line);
  padding: 0.05rem 0.3rem;
  background: var(--bg);
}

footer {
  margin-top: 0.6rem;
  font-size: 11px;
}

footer a {
  color: var(--fg-muted);
  text-decoration: none;
}

footer a:hover {
  color: var(--fg);
  text-decoration: underline;
}

@media (max-width: 720px) {
  .link-head {
    display: none;
  }

  .link-row {
    grid-template-columns: 1fr;
    gap: 0.15rem;
  }

  .link-row .note {
    justify-self: start;
  }
}
`;

const BROWSE_JS = `function normalizePath(pathname) {
  if (!pathname || pathname === '/') return '/';
  const trimmed = pathname.replace(/\\/+$/, '') || '/';
  return trimmed.startsWith('/') ? trimmed : \`/\${trimmed}\`;
}

function readBrowseSrc() {
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get('src');
  if (fromQuery) return normalizePath(fromQuery);
  const path = normalizePath(window.location.pathname);
  if (path === '/_view/browse.html' || path === '/index.html') return '/';
  return path;
}

const CATALOG_INDEX_PATHS = new Set(['/country/us/county', '/country/us/state', '/country/us/city', '/country/us/zip', '/country/ca/province', '/country/ca/territory', '/country/ca/city', '/h3', '/country/us/venues', '/country/us/dma', '/country/us/dma/regions']);

function resolveJsonPath(src) {
  const path = normalizePath(src);
  if (path === '/index.html' || path === '/_view/browse.html') return '/index.json';
  if (path === '/') return '/index.json';
  if (path.endsWith('/index') && !path.endsWith('.json')) return \`\${path}.json\`;
  if (/^\\/us\\/venues\\/h3\\/[0-9a-f]+$/.test(path)) return path;
  if (/^\\/h3\\/r\\d+$/.test(path)) return \`\${path}/index.json\`;
  if (CATALOG_INDEX_PATHS.has(path)) return \`\${path}/index.json\`;
  if (path === '/us/county.json' || path === '/country/us/county.json') return '/country/us/county/index.json';
  if (path === '/us/state.json' || path === '/country/us/state.json') return '/country/us/state/index.json';
  if (path === '/us/city.json' || path === '/country/us/city.json') return '/country/us/city/index.json';
  if (path === '/us/zip.json' || path === '/country/us/zip.json') return '/country/us/zip/index.json';
  const segments = path.split('/').filter(Boolean);
  if (segments.length === 1 && !path.includes('.')) return \`\${path}/index.json\`;
  if (path.endsWith('.json')) return path;
  return \`\${path}/index.json\`;
}

const SEGMENT_LABELS = {
  us: 'United States',
  county: 'Counties',
  state: 'States',
  province: 'Provinces',
  territory: 'Territories',
  city: 'Cities',
  zip: 'ZIP codes',
  markets: 'Markets',
  dma: 'DMA',
  venues: 'Venues',
  cell: 'Cell crosswalk',
};

function browseSegmentLabel(segment, index, segments) {
  if (index === 0 && SEGMENT_LABELS[segment]) return SEGMENT_LABELS[segment];
  if (index > 0 && segments[index - 1] === 'state' && segment.length === 2) {
    return segment.toUpperCase();
  }
  if (index > 0 && segments[index - 1] === 'city' && segment.length === 2) {
    return segment.toUpperCase();
  }
  if (segment === 'index') return 'index';
  return SEGMENT_LABELS[segment] ?? segment;
}

function buildBrowseBreadcrumbItems(src, leafLabel) {
  const path = normalizePath(src);
  const segments = path.split('/').filter(Boolean);
  const items = [{ href: '/', label: 'globe' }];
  let acc = '';
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    acc += '/' + segment;
    const isLast = i === segments.length - 1;
    items.push({
      href: isLast ? null : acc,
      label: isLast && leafLabel ? leafLabel : browseSegmentLabel(segment, i, segments),
    });
  }
  return items;
}

function renderBrowseBreadcrumb(src, leafLabel) {
  const crumb = document.getElementById('crumb');
  if (!crumb) return;
  crumb.replaceChildren();
  for (const [index, item] of buildBrowseBreadcrumbItems(src, leafLabel).entries()) {
    if (index > 0) {
      const sep = document.createElement('span');
      sep.className = 'crumb-sep';
      sep.setAttribute('aria-hidden', 'true');
      sep.textContent = '/';
      crumb.appendChild(sep);
    }
    if (item.href) {
      const link = document.createElement('a');
      link.href = item.href;
      link.textContent = item.label;
      crumb.appendChild(link);
      continue;
    }
    const current = document.createElement('span');
    current.textContent = item.label;
    current.setAttribute('aria-current', 'page');
    crumb.appendChild(current);
  }
}

function isShapePath(path) {
  return /^\\/us\\/county\\/\\d{5}$/.test(normalizePath(path));
}

function storageToBrowseHref(path) {
  if (!path) return path;
  if (path.endsWith('/index.json')) return path.slice(0, -'/index.json'.length) || '/';
  if (path.endsWith('.json')) return path.slice(0, -'.json'.length);
  return path;
}

function entryBrowseHref(entry) {
  const index = entry.index ?? '';
  if (index) return storageToBrowseHref(index);
  return storageToBrowseHref(entry.url ?? '');
}

function addRow(container, { href, label, path, note }) {
  const row = document.createElement('div');
  row.className = 'link-row';
  const main = document.createElement('a');
  main.href = href;
  main.textContent = label;
  row.appendChild(main);
  if (path) {
    const code = document.createElement('span');
    code.className = 'path';
    code.textContent = path;
    row.appendChild(code);
  }
  if (note) {
    const meta = document.createElement('span');
    meta.className = 'note';
    meta.textContent = note;
    row.appendChild(meta);
  }
  container.appendChild(row);
}

function collectLinks(data, src) {
  const links = [];
  if (Array.isArray(data.children)) {
    for (const child of data.children) {
      const href = child.url ?? child.index;
      links.push({
        href,
        label: child.label,
        path: child.index ?? child.url,
        note: child.description,
      });
    }
  }
  if (Array.isArray(data.entries)) {
    for (const entry of data.entries) {
      links.push({
        href: entryBrowseHref(entry),
        label: entry.name ?? entry.slug,
        path: entry.url,
        note: entry.bytes ? \`\${Math.round(entry.bytes / 1024)} KB\` : undefined,
      });
    }
  }
  for (const section of ['types', 'brands']) {
    const nested = data[section];
    if (nested && Array.isArray(nested.entries)) {
      for (const entry of nested.entries) {
        links.push({
          href: entryBrowseHref(entry),
          label: entry.name ?? entry.slug,
          path: entry.url,
          note: entry.bytes ? \`\${Math.round(entry.bytes / 1024)} KB\` : undefined,
        });
      }
    }
  }
  if (Array.isArray(data.states)) {
    for (const state of data.states) {
      links.push({
        href: state.index ?? state.url,
        label: state.name ?? state.code?.toUpperCase(),
        path: state.url,
        note: state.countyCount ? \`\${state.countyCount} counties\` : undefined,
      });
    }
  }
  if (Array.isArray(data.counties)) {
    for (const county of data.counties) {
      links.push({
        href: county.url ?? \`/country/us/county/\${county.fips}\`,
        label: county.name ?? county.fips,
        path: county.url ?? county.fips,
      });
    }
  }
  if (Array.isArray(data.tiers)) {
    for (const tier of data.tiers) {
      const index = tier.index ?? '';
      const href = index.endsWith('/index.json')
        ? index.slice(0, -'/index.json'.length)
        : typeof tier.resolution === 'number'
          ? \`/h3/r\${tier.resolution}\`
          : index;
      if (!href) continue;
      links.push({
        href,
        label: typeof tier.resolution === 'number' ? \`r\${tier.resolution}\` : index,
        path: tier.index ?? href,
        note: tier.cellCount ? \`\${tier.cellCount} cells\` : undefined,
      });
    }
  }
  if (Array.isArray(data.cells)) {
    for (const cell of data.cells) {
      const href = cell.url ?? '';
      if (!href) continue;
      links.push({
        href,
        label: cell.id ?? href,
        path: href,
        note: cell.zipCount ? \`\${cell.zipCount} zips\` : undefined,
      });
    }
  }
  if (Array.isArray(data.regions)) {
    for (const region of data.regions) {
      links.push({
        href: region.url ?? '',
        label: region.id ?? '',
        path: region.url ?? '',
        note: region.cellCount ? \`\${region.cellCount} cells\` : undefined,
      });
    }
  }
  if (Array.isArray(data.assets) && links.length === 0) {
    for (const asset of data.assets) {
      links.push({
        href: asset.url,
        label: asset.name ?? asset.slug,
        path: asset.url,
        note: asset.kind,
      });
    }
  }
  if (normalizePath(src) !== '/' && Array.isArray(data.providers)) {
    for (const provider of data.providers) {
      links.push({
        href: provider.indexUrl,
        label: provider.label ?? provider.id,
        path: provider.indexUrl,
      });
    }
  }
  return links;
}

const BROWSE_LINKS_BATCH_SIZE = 25;

function appendLinkRows(container, links, start, end) {
  for (let index = start; index < end; index++) {
    addRow(container, links[index]);
  }
}

function setupInfiniteBrowseLinks(container, links) {
  let renderedCount = 0;
  const threshold = 32;

  function appendBatch(targetCount) {
    const end = Math.min(targetCount, links.length);
    if (end <= renderedCount) return;
    appendLinkRows(container, links, renderedCount, end);
    renderedCount = end;
  }

  function onScroll() {
    if (renderedCount >= links.length) return;
    const scrollY = window.scrollY ?? document.documentElement.scrollTop;
    const viewportBottom = scrollY + window.innerHeight;
    const pageBottom = document.documentElement.scrollHeight;
    if (viewportBottom >= pageBottom - threshold) {
      appendBatch(renderedCount + BROWSE_LINKS_BATCH_SIZE);
    }
  }

  appendBatch(BROWSE_LINKS_BATCH_SIZE);
  if (renderedCount < links.length) {
    window.addEventListener('scroll', onScroll, { passive: true });
  }
}

async function loadJson(jsonPath) {
  const response = await fetch(new URL(jsonPath, window.location.origin).toString(), {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(\`failed to load \${jsonPath} (\${response.status})\`);
  }
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const body = (await response.text()).trim().slice(0, 96);
    throw new Error(\`expected json from \${jsonPath}, got \${contentType || 'unknown'}: \${body}\`);
  }
  return response.json();
}

async function loadData(src, jsonPath) {
  const boot = document.getElementById('globe-boot');
  if (boot?.textContent?.trim()) {
    return JSON.parse(boot.textContent);
  }
  return loadJson(jsonPath);
}

async function main() {
  const src = readBrowseSrc();
  const jsonPath = resolveJsonPath(src);
  const title = document.getElementById('title');
  const meta = document.getElementById('meta');
  const links = document.getElementById('links');
  const jsonLink = document.getElementById('json-link');
  const crumb = document.getElementById('crumb');

  if (!title || !links) {
    throw new Error('browse view markup missing');
  }

  if (jsonLink) jsonLink.href = jsonPath;

  const data = await loadData(src, jsonPath);

  const pageTitle = data.title ?? data.label ?? data.packageId ?? src;
  renderBrowseBreadcrumb(src, src === '/' ? null : pageTitle);
  title.textContent = pageTitle;
  title.hidden = false;
  title.classList.remove('error');
  const count =
    data.count ??
    data.assetCount ??
    data.entries?.length ??
    data.children?.length ??
    data.types?.count ??
    data.states?.length;
  meta.textContent = [
    src,
    count != null ? \`\${count} entries\` : null,
    data.builtAt ? \`built \${new Date(data.builtAt).toISOString()}\` : null,
  ]
    .filter(Boolean)
    .join('  ');

  links.replaceChildren();
  setupInfiniteBrowseLinks(links, collectLinks(data, src));

  if (isShapePath(src)) {
    addRow(links, {
      href: \`/_view/shape.html?src=\${encodeURIComponent(src)}\`,
      label: 'Map preview',
      path: src,
    });
  }
}

main().catch((error) => {
  const title = document.getElementById('title');
  const meta = document.getElementById('meta');
  const message = error instanceof Error ? error.message : String(error);
  if (title) {
    title.textContent = message;
    title.hidden = false;
    title.classList.add('error');
  }
  if (meta) meta.textContent = 'error';
});
`;

const SHAPE_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="referrer" content="origin">
${FAVICON_LINK}  <title>Shapes</title>
  __VIEW_IMPORT_MAP__
  <link rel="stylesheet" href="/_view/theme.css">
  <link rel="stylesheet" href="/_view/__MAP_VENDOR_CSS__">
  <link rel="stylesheet" href="/_view/shape.css">
  <link rel="stylesheet" href="/_view/shape-shell.css">
</head>
<body>
  <div id="app">
    <div class="globe-body">
      <aside class="left-column" aria-label="Browse and data">
        <section id="browse-panel" class="browse-panel" aria-label="Browse">
          <div id="browse-columns" class="browse-columns" role="navigation" aria-label="Browse hierarchy"></div>
        </section>
        <section id="json-panels" class="json-panels" aria-label="Data JSON">
          <section id="json-panel-catalog" class="json-panel json-panel-split" hidden aria-label="Catalog JSON">
            <div class="json-panel-head">
              <span class="json-panel-label">Catalog JSON</span>
              <a id="json-catalog-raw-link" class="json-panel-raw" href="#" target="_blank" rel="noopener">raw</a>
            </div>
            <pre id="json-catalog-code" class="json-code" tabindex="0"></pre>
          </section>
          <section id="json-panel-geojson" class="json-panel json-panel-split" aria-label="GeoJSON">
            <div class="json-panel-head">
              <span class="json-panel-label">GeoJSON</span>
              <a id="json-geojson-raw-link" class="json-panel-raw" href="#" target="_blank" rel="noopener">raw</a>
            </div>
            <pre id="json-geojson-code" class="json-code" tabindex="0"></pre>
          </section>
        </section>
      </aside>
      <div id="map-host" aria-label="Map preview"></div>
    </div>
  </div>
  <script type="application/json" id="globe-shape-src"></script>
  <script type="application/json" id="globe-view-config"></script>
  <script type="module" src="/_view/shape.js"></script>
</body>
</html>
`;

const SHAPE_CSS = `${GLOBE_VIEW_THEME}

html, body {
  margin: 0;
  height: 100%;
  min-height: 100dvh;
  overflow: hidden;
  background: var(--bg);
}

#app {
  display: flex;
  flex-direction: column;
  height: 100dvh;
  min-height: 100dvh;
}

.globe-body {
  display: flex;
  flex: 1 1 auto;
  min-height: 0;
  align-items: stretch;
}

.left-column {
  flex: 0 0 40rem;
  max-width: 56rem;
  min-width: 24rem;
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-right: 1px solid var(--line);
  background: var(--bg);
}

.browse-columns {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  align-items: stretch;
  overflow-x: auto;
  overflow-y: hidden;
}

.browse-column {
  flex: 0 0 11rem;
  min-width: 11rem;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.browse-column + .browse-column {
  border-left: 1px solid var(--line-dim);
}

.browse-column[hidden] {
  display: none;
}

.browse-column-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.35rem;
  padding: 0.35rem 0.55rem;
  font-family: var(--font-mono);
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--fg-dim);
  border-bottom: 1px solid var(--line-dim);
  background: var(--bg-panel);
}

.browse-column-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.browse-column-count {
  flex: 0 0 auto;
  color: var(--fg-muted);
  font-variant-numeric: tabular-nums;
}

.browse-panel {
  flex: 1 1 55%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-bottom: 1px solid var(--line);
}

.browse-links {
  flex: 1 1 0;
  min-height: 0;
  overflow: auto;
  font-family: var(--font-mono);
  font-size: 12px;
  text-transform: uppercase;
}

.browse-row {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.2rem 0.5rem;
  padding: 0.35rem 0.65rem;
  border-bottom: 1px solid var(--line-dim);
}

.browse-row.is-active {
  background: var(--bg-hover);
  box-shadow: inset 3px 0 0 var(--accent, #2563eb);
}

.browse-row a {
  display: block;
  min-width: 0;
  color: var(--fg);
  text-decoration: none;
  font-weight: 500;
  cursor: pointer;
}

.browse-row a:hover {
  text-decoration: underline;
}

.browse-count {
  color: var(--fg-muted);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.json-panels {
  flex: 1 1 45%;
  min-height: 8rem;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  background: var(--bg);
}

.json-panels-split {
  flex-direction: row;
}

.json-panels-split .json-panel-split + .json-panel-split {
  border-left: 1px solid var(--line-dim);
}

.json-panel {
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--bg);
}

.json-panels:not(.json-panels-split) .json-panel-split {
  flex: 1 1 auto;
}

.json-panels-split .json-panel-split {
  flex: 1 1 0;
  min-width: 0;
}

.json-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.45rem 0.65rem;
  font-family: var(--font-mono);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--fg-dim);
  border-bottom: 1px solid var(--line-dim);
  background: var(--bg-panel);
}

.json-panel-raw {
  color: var(--fg);
  text-decoration: none;
}

.json-panel-raw:hover {
  color: var(--fg-muted);
  text-decoration: underline;
}

.json-code {
  flex: 1 1 0;
  min-height: 0;
  margin: 0;
  padding: 0.65rem 0.75rem;
  overflow: auto;
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1.45;
  color: var(--fg);
  background: var(--bg);
  white-space: pre-wrap;
  word-break: break-word;
}

.json-code .json-key {
  color: #0b6e99;
}

.json-code .json-string {
  color: #1a7f37;
}

.json-code .json-number {
  color: #953800;
}

.json-code .json-boolean {
  color: #6f42c1;
}

.json-code .json-null {
  color: #6f42c1;
}

.json-code .json-punct {
  color: var(--fg-dim);
}

#map-host {
  flex: 1 1 auto;
  min-height: 16rem;
  min-width: 0;
  position: relative;
  overflow: hidden;
  background: var(--bg-panel);
}

#map-host gk-map {
  display: block;
  width: 100%;
  height: 100%;
}

@media (max-width: 720px) {
  .globe-body {
    flex-direction: column;
  }

  .left-column {
    flex: 0 0 52%;
    max-width: none;
    min-width: 0;
    border-right: none;
    border-bottom: 1px solid var(--line);
  }
}
`;

function readEnvValue(filePath: string, key: string): string | undefined {
  if (!fs.existsSync(filePath)) return undefined;
  const prefix = `${key}=`;
  for (const line of fs.readFileSync(filePath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.startsWith(prefix)) continue;
    const value = trimmed.slice(prefix.length).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      return value.slice(1, -1);
    }
    return value;
  }
  return undefined;
}

function embedViewConfigInHtml(html: string): string {
  const maptilerKey = resolveMaptilerKey();
  if (!maptilerKey) return html;
  const filled = `<script type="application/json" id="globe-view-config">${JSON.stringify({ maptilerKey }).replace(/</g, '\\u003c')}</script>`;
  return html.replace(
    '<script type="application/json" id="globe-view-config"></script>',
    filled
  );
}

/** Local static preview only — excluded from Vercel deploy via .vercelignore. */
export function writeLocalViewConfig(viewDir: string): void {
  const maptilerKey = resolveMaptilerKey();
  if (!maptilerKey) return;
  fs.writeFileSync(
    path.join(viewDir, 'config.json'),
    `${JSON.stringify({ maptilerKey })}\n`,
    'utf8'
  );
}

export function resolveMaptilerKey(): string {
  const fromEnv = process.env.MAPTILER_KEY ?? process.env.VITE_MAPTILER_KEY;
  if (fromEnv) return fromEnv;

  const candidates = [
    path.join(GEO_PIPELINE_ROOT, 'secrets.env'),
    path.join(GEO_PIPELINE_ROOT, '../../geokit/packages/env/.env'),
    path.join(GEO_PIPELINE_ROOT, '../../geokit/packages/core/.env'),
    path.join(GEO_PIPELINE_ROOT, '../../../apps/fieldwise-app/.env'),
  ];

  for (const filePath of candidates) {
    const value = readEnvValue(filePath, 'MAPTILER_KEY');
    if (value) return value;
  }

  return '';
}


function packageExportAliases(
  packageName: string,
  packageRoot: string,
  useSource = true
): Record<string, string> {
  const pkgPath = path.join(packageRoot, 'package.json');
  if (!fs.existsSync(pkgPath)) return {};
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as {
    exports?: Record<string, string | { source?: string; import?: string; default?: string }>;
  };
  const aliases: Record<string, string> = {};
  for (const [key, entry] of Object.entries(pkg.exports ?? {})) {
    if (typeof entry === 'string') {
      if (!entry.startsWith('@')) continue;
      continue;
    }
    const rel =
      useSource && entry?.source
        ? entry.source
        : entry?.import ?? entry?.default;
    if (!rel || typeof rel !== 'string' || !/\.(?:[cm]?[jt]s)$/.test(rel)) continue;
    const resolved = path.join(packageRoot, rel);
    if (!fs.existsSync(resolved)) continue;
    if (key === '.') continue;
    const specifier = `${packageName}/${key.slice(2)}`;
    aliases[specifier] = resolved;
  }
  return aliases;
}

function geokitUiRoot(): string {
  return path.join(GEO_PIPELINE_ROOT, '../../geokit/packages/ui');
}

function resolveGeokitThemeCss(): string {
  const uiRoot = geokitUiRoot();
  const candidates = [
    path.join(uiRoot, 'src/theme.css'),
    path.join(uiRoot, 'dist/ui/theme.css'),
    path.join(GEO_PIPELINE_ROOT, 'node_modules/@geokit/ui/src/theme.css'),
    path.join(GEO_PIPELINE_ROOT, 'node_modules/@geokit/ui/dist/ui/theme.css'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return fs.readFileSync(candidate, 'utf8');
    }
  }
  throw new Error('globe dist view: missing geokit theme.css');
}


function resolveShapesPackageRoot(): string {
  return path.join(GEO_PIPELINE_ROOT, '..');
}

function readInstalledPackageVersion(packageName: string): string {
  const pkgPath = path.join(resolveShapesPackageRoot(), 'node_modules', packageName, 'package.json');
  if (!fs.existsSync(pkgPath)) return '0';
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { version?: string };
  return pkg.version ?? '0';
}

function viewVendorUrl(fileName: string, version: string): string {
  const query = encodeURIComponent(version);
  return `/_view/${VIEW_VENDOR_DIR}/${fileName}?v=${query}`;
}

function buildViewImportMapScript(): string {
  const maptilerVersion = readInstalledPackageVersion('@maptiler/sdk');
  const maptilerUrl = viewVendorUrl(VIEW_MAPTILER_VENDOR_FILE, maptilerVersion);
  const payload = {
    imports: {
      '@maptiler/sdk': maptilerUrl,
      'maplibre-gl': maptilerUrl,
    },
  };
  return `<script type="importmap">${JSON.stringify(payload)}</script>`;
}

function buildMaptilerVendorBundle(vendorDir: string): void {
  ensureDir(vendorDir);
  const vendorEntry = path.join(moduleDir, 'view/maptiler-vendor.entry.ts');
  esbuild.buildSync({
    entryPoints: [vendorEntry],
    outfile: path.join(vendorDir, VIEW_MAPTILER_VENDOR_FILE),
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: ['es2022'],
    treeShaking: true,
    logLevel: 'silent',
  });

  const cssSource = path.join(
    resolveShapesPackageRoot(),
    'node_modules/@maptiler/sdk/dist/maptiler-sdk.css'
  );
  if (!fs.existsSync(cssSource)) {
    throw new Error(`globe dist view: missing ${cssSource}`);
  }
  fs.copyFileSync(cssSource, path.join(vendorDir, VIEW_MAPTILER_VENDOR_CSS));
}

function bundleShapeViewer(outFile: string): void {
  const entry = path.join(moduleDir, 'view/shape-viewer.entry.ts');
  const geokitRoot = path.join(GEO_PIPELINE_ROOT, '../../geokit/packages');
  const uiRoot = geokitUiRoot();
  const uiSrc = (rel: string) => path.join(uiRoot, 'src', rel);
  const polygonEntry = uiSrc('components/elements/polygon.ts');
  const coreRoot = path.join(geokitRoot, 'core');
  const geokitAliases: Record<string, string> = {
    '@geokit/core/config/tile-cdn': path.join(uiRoot, 'src/config/tile-cdn.ts'),
    '@geokit/core/config/map-style': path.join(uiRoot, 'src/config/map-style.ts'),
    '@geokit/core/geojson-loader': path.join(uiRoot, 'src/geojson-loader/index.ts'),
    '@geokit/core/h3': path.join(coreRoot, 'src/utils/h3/index.ts'),
    '@geokit/core/geohash': path.join(coreRoot, 'src/utils/geohash/index.ts'),
    '@geokit/core/geojson': path.join(coreRoot, 'src/utils/geojson/index.ts'),
    ...packageExportAliases('@geokit/ui', uiRoot, true),
    '@geokit/ui/dev-proxy/maptiler': uiSrc('dev-proxy/maptiler-dev-proxy.ts'),
    '@geokit/ui/components/elements/map/map': uiSrc('components/elements/map/map.ts'),
    '@globe/polygon/register': polygonEntry,
    ...packageExportAliases('@geokit/h3', path.join(geokitRoot, 'h3'), true),
    ...packageExportAliases('@geokit/env', path.join(geokitRoot, 'env'), true),
  };

  esbuild.buildSync({
    entryPoints: [entry],
    outfile: outFile,
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: ['es2022'],
    logLevel: 'silent',
    sourcemap: false,
    treeShaking: true,
    external: [...VIEW_MAP_EXTERNALS],
    alias: geokitAliases,
  });
}


function withShapeScriptCacheBust(html: string, builtAt?: string): string {
  const version = encodeURIComponent(builtAt ?? new Date().toISOString());
  return html.replace('/_view/shape.js', `/_view/shape.js?v=${version}`);
}

export function writeShapesCdnViewAssets(
  destRoot: string,
  options: { rootManifest?: unknown } = {}
): void {
  const viewDir = path.join(destRoot, '_view');
  const vendorDir = path.join(viewDir, VIEW_VENDOR_DIR);
  ensureDir(viewDir);

  buildMaptilerVendorBundle(vendorDir);
  const maptilerSdkVersion = readInstalledPackageVersion('@maptiler/sdk');
  const viewHtmlTemplate = SHAPE_HTML.replace('__VIEW_IMPORT_MAP__', buildViewImportMapScript()).replace(
    '__MAP_VENDOR_CSS__',
    `${VIEW_VENDOR_DIR}/${VIEW_MAPTILER_VENDOR_CSS}?v=${encodeURIComponent(maptilerSdkVersion)}`
  );

  const viewCacheVersion = new Date().toISOString();
  const viewHtml = withShapeScriptCacheBust(embedViewConfigInHtml(viewHtmlTemplate), viewCacheVersion);
  fs.writeFileSync(path.join(viewDir, 'shape.html'), viewHtml, 'utf8');
  fs.writeFileSync(path.join(viewDir, 'browse.html'), viewHtml, 'utf8');
  fs.writeFileSync(path.join(viewDir, 'browse.css'), BROWSE_CSS, 'utf8');
  fs.writeFileSync(path.join(viewDir, 'browse.js'), BROWSE_JS, 'utf8');
  fs.writeFileSync(path.join(viewDir, 'theme.css'), resolveGeokitThemeCss(), 'utf8');
  fs.writeFileSync(path.join(viewDir, 'favicon.svg'), FAVICON_SVG, 'utf8');
  fs.writeFileSync(path.join(destRoot, 'favicon.svg'), FAVICON_SVG, 'utf8');

  const bootScript = options.rootManifest
    ? `<script type="application/json" id="globe-boot">${JSON.stringify(options.rootManifest).replace(/</g, '\\u003c')}</script>\n  `
    : '';
  const indexHtml = embedViewConfigInHtml(
    bootScript
      ? viewHtmlTemplate.replace(
          '  <script type="application/json" id="globe-shape-src"></script>',
          `  ${bootScript}<script type="application/json" id="globe-shape-src"></script>`
        )
      : viewHtmlTemplate
  );
  fs.writeFileSync(path.join(destRoot, 'index.html'), withShapeScriptCacheBust(indexHtml, viewCacheVersion), 'utf8');
  writeLocalViewConfig(viewDir);

  bundleShapeViewer(path.join(viewDir, 'shape.js'));
  // esbuild emits MapLibre CSS as shape.css — write layout rules after so they are not clobbered
  fs.writeFileSync(path.join(viewDir, 'shape-shell.css'), SHAPE_CSS, 'utf8');
}
