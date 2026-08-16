import { resolveGlobeCdnBrowseJsonPath } from '@corio-platforms/globe-static/edge';
import { normalizeShapePath } from './shape-json-panel.js';

export type BrowseLink = {
  href: string;
  label: string;
  path?: string;
  note?: string;
};

export function resolveBrowseJsonPath(src: string): string {
  return resolveGlobeCdnBrowseJsonPath(normalizeShapePath(src));
}

export function parentBrowsePath(src: string): string | null {
  const path = normalizeShapePath(src);
  if (/^\/us\/county\/\d{5}$/.test(path)) return '/us/county';
  if (/^\/us\/zip\/\d{5}$/.test(path)) return '/us/zip';
  if (/^\/markets\/dma\/[^/]+$/.test(path)) return '/markets/dma';
  if (/^\/us\/venues\/h3\/[0-9a-f]+$/.test(path)) return '/us/venues';
  if (/^\/cell\/r\d+\/[0-9a-f]+$/.test(path)) {
    return path.replace(/\/[^/]+$/, '');
  }
  if (/^\/cell\/r\d+$/.test(path)) return '/cell';
  return null;
}

function cellTierBrowseHref(row: Record<string, unknown>): string {
  const index = String(row.index ?? '');
  if (index.endsWith('/index.json')) {
    return index.slice(0, -'/index.json'.length);
  }
  if (typeof row.resolution === 'number') {
    return `/cell/r${row.resolution}`;
  }
  return index;
}

export function collectBrowseLinks(data: Record<string, unknown>, src: string): BrowseLink[] {
  const links: BrowseLink[] = [];

  if (Array.isArray(data.children)) {
    for (const child of data.children) {
      if (!child || typeof child !== 'object') continue;
      const row = child as Record<string, unknown>;
      const href = String(row.url ?? row.index ?? '');
      if (!href) continue;
      links.push({
        href,
        label: String(row.label ?? row.id ?? href),
        path: String(row.index ?? row.url ?? ''),
        note: typeof row.description === 'string' ? row.description : undefined,
      });
    }
  }

  if (Array.isArray(data.entries)) {
    for (const entry of data.entries.slice(0, 200)) {
      if (!entry || typeof entry !== 'object') continue;
      const row = entry as Record<string, unknown>;
      links.push({
        href: String(row.index ?? row.url ?? ''),
        label: String(row.name ?? row.slug ?? ''),
        path: String(row.url ?? ''),
        note: typeof row.bytes === 'number' ? `${Math.round(row.bytes / 1024)} KB` : undefined,
      });
    }
    if (data.entries.length > 200) {
      links.push({
        href: resolveBrowseJsonPath(src),
        label: `… and ${data.entries.length - 200} more (view JSON)`,
        path: resolveBrowseJsonPath(src),
      });
    }
  }

  for (const section of ['types', 'brands'] as const) {
    const nested = data[section];
    if (!nested || typeof nested !== 'object') continue;
    const nestedEntries = (nested as Record<string, unknown>).entries;
    if (!Array.isArray(nestedEntries)) continue;
    for (const entry of nestedEntries.slice(0, 200)) {
      if (!entry || typeof entry !== 'object') continue;
      const row = entry as Record<string, unknown>;
      links.push({
        href: String(row.index ?? row.url ?? ''),
        label: String(row.name ?? row.slug ?? ''),
        path: String(row.url ?? ''),
      });
    }
  }

  if (Array.isArray(data.states)) {
    for (const state of data.states) {
      if (!state || typeof state !== 'object') continue;
      const row = state as Record<string, unknown>;
      links.push({
        href: String(row.index ?? row.url ?? ''),
        label: String(row.name ?? row.code ?? '').toUpperCase(),
        path: String(row.url ?? ''),
        note: typeof row.countyCount === 'number' ? `${row.countyCount} counties` : undefined,
      });
    }
  }

  if (Array.isArray(data.counties)) {
    for (const county of data.counties.slice(0, 200)) {
      if (!county || typeof county !== 'object') continue;
      const row = county as Record<string, unknown>;
      links.push({
        href: String(row.url ?? `/us/county/${row.fips ?? ''}`),
        label: String(row.name ?? row.fips ?? ''),
        path: String(row.url ?? row.fips ?? ''),
      });
    }
  }

  if (Array.isArray(data.tiers)) {
    for (const tier of data.tiers) {
      if (!tier || typeof tier !== 'object') continue;
      const row = tier as Record<string, unknown>;
      const href = cellTierBrowseHref(row);
      if (!href) continue;
      links.push({
        href,
        label:
          typeof row.resolution === 'number'
            ? `r${row.resolution}`
            : String(row.index ?? href),
        path: String(row.index ?? href),
        note: typeof row.cellCount === 'number' ? `${row.cellCount} cells` : undefined,
      });
    }
  }

  if (Array.isArray(data.cells)) {
    for (const cell of data.cells.slice(0, 200)) {
      if (!cell || typeof cell !== 'object') continue;
      const row = cell as Record<string, unknown>;
      const href = String(row.url ?? '');
      if (!href) continue;
      links.push({
        href,
        label: String(row.id ?? href),
        path: href,
        note: typeof row.zipCount === 'number' ? `${row.zipCount} zips` : undefined,
      });
    }
    if (data.cells.length > 200) {
      links.push({
        href: resolveBrowseJsonPath(src),
        label: `… and ${data.cells.length - 200} more (view JSON)`,
        path: resolveBrowseJsonPath(src),
      });
    }
  }

  if (Array.isArray(data.regions)) {
    for (const region of data.regions) {
      if (!region || typeof region !== 'object') continue;
      const row = region as Record<string, unknown>;
      links.push({
        href: String(row.url ?? ''),
        label: String(row.id ?? ''),
        path: String(row.url ?? ''),
        note: typeof row.cellCount === 'number' ? `${row.cellCount} cells` : undefined,
      });
    }
  }

  if (Array.isArray(data.assets) && links.length === 0) {
    for (const asset of data.assets) {
      if (!asset || typeof asset !== 'object') continue;
      const row = asset as Record<string, unknown>;
      links.push({
        href: String(row.url ?? ''),
        label: String(row.name ?? row.slug ?? ''),
        path: String(row.url ?? ''),
        note: typeof row.kind === 'string' ? row.kind : undefined,
      });
    }
  }

  if (Array.isArray(data.providers)) {
    for (const provider of data.providers) {
      if (!provider || typeof provider !== 'object') continue;
      const row = provider as Record<string, unknown>;
      links.push({
        href: String(row.indexUrl ?? ''),
        label: String(row.label ?? row.id ?? ''),
        path: String(row.indexUrl ?? ''),
      });
    }
  }

  return links;
}

export async function fetchBrowseDocument(src: string): Promise<Record<string, unknown>> {
  const jsonPath = resolveBrowseJsonPath(src);
  const response = await fetch(new URL(jsonPath, window.location.origin).toString(), {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Failed to load browse JSON (${response.status})`);
  }
  return (await response.json()) as Record<string, unknown>;
}

export function renderBrowseLinks(
  container: HTMLElement,
  links: BrowseLink[],
  activeHref: string | null
): void {
  container.replaceChildren();
  const normalizedActive = activeHref ? normalizeShapePath(activeHref) : null;

  for (const link of links) {
    const row = document.createElement('div');
    row.className = 'browse-row';
    const href = normalizeShapePath(link.href);
    if (normalizedActive && href === normalizedActive) {
      row.classList.add('is-active');
    }

    const main = document.createElement('a');
    main.href = href;
    main.textContent = link.label;
    row.appendChild(main);

    if (link.path) {
      const pathEl = document.createElement('span');
      pathEl.className = 'browse-path';
      pathEl.textContent = link.path;
      row.appendChild(pathEl);
    }

    if (link.note) {
      const note = document.createElement('span');
      note.className = 'browse-note';
      note.textContent = link.note;
      row.appendChild(note);
    }

    container.appendChild(row);
  }
}
