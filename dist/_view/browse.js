function normalizePath(pathname) {
  if (!pathname || pathname === '/') return '/';
  const trimmed = pathname.replace(/\/+$/, '') || '/';
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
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
  if (path.endsWith('/index') && !path.endsWith('.json')) return `${path}.json`;
  if (/^\/us\/venues\/h3\/[0-9a-f]+$/.test(path)) return path;
  if (/^\/h3\/r\d+$/.test(path)) return `${path}/index.json`;
  if (CATALOG_INDEX_PATHS.has(path)) return `${path}/index.json`;
  if (path === '/us/county.json' || path === '/country/us/county.json') return '/country/us/county/index.json';
  if (path === '/us/state.json' || path === '/country/us/state.json') return '/country/us/state/index.json';
  if (path === '/us/city.json' || path === '/country/us/city.json') return '/country/us/city/index.json';
  if (path === '/us/zip.json' || path === '/country/us/zip.json') return '/country/us/zip/index.json';
  const segments = path.split('/').filter(Boolean);
  if (segments.length === 1 && !path.includes('.')) return `${path}/index.json`;
  if (path.endsWith('.json')) return path;
  return `${path}/index.json`;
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
  return /^\/us\/county\/\d{5}$/.test(normalizePath(path));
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
        note: entry.bytes ? `${Math.round(entry.bytes / 1024)} KB` : undefined,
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
          note: entry.bytes ? `${Math.round(entry.bytes / 1024)} KB` : undefined,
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
        note: state.countyCount ? `${state.countyCount} counties` : undefined,
      });
    }
  }
  if (Array.isArray(data.counties)) {
    for (const county of data.counties) {
      links.push({
        href: county.url ?? `/country/us/county/${county.fips}`,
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
          ? `/h3/r${tier.resolution}`
          : index;
      if (!href) continue;
      links.push({
        href,
        label: typeof tier.resolution === 'number' ? `r${tier.resolution}` : index,
        path: tier.index ?? href,
        note: tier.cellCount ? `${tier.cellCount} cells` : undefined,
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
        note: cell.zipCount ? `${cell.zipCount} zips` : undefined,
      });
    }
  }
  if (Array.isArray(data.regions)) {
    for (const region of data.regions) {
      links.push({
        href: region.url ?? '',
        label: region.id ?? '',
        path: region.url ?? '',
        note: region.cellCount ? `${region.cellCount} cells` : undefined,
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
    throw new Error(`failed to load ${jsonPath} (${response.status})`);
  }
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const body = (await response.text()).trim().slice(0, 96);
    throw new Error(`expected json from ${jsonPath}, got ${contentType || 'unknown'}: ${body}`);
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
    count != null ? `${count} entries` : null,
    data.builtAt ? `built ${new Date(data.builtAt).toISOString()}` : null,
  ]
    .filter(Boolean)
    .join('  ');

  links.replaceChildren();
  setupInfiniteBrowseLinks(links, collectLinks(data, src));

  if (isShapePath(src)) {
    addRow(links, {
      href: `/_view/shape.html?src=${encodeURIComponent(src)}`,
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
