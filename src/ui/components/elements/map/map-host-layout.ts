/** Layout helpers for pool-managed card previews (ws-map often sizes after ancestor flex). */

/**
 * Default box for a connected map host. An author stylesheet height (for example
 * `.base-map { height: 340px }`) must win. Inline `height: 100%` is only the
 * fallback when nothing else sizes the host, so it can fill a sized parent.
 */
export function applyDefaultMapHostBox(host: HTMLElement): void {
  if (!host.style.display || host.style.display === 'inline') {
    host.style.display = 'block';
  }
  if (!host.style.width) {
    host.style.width = '100%';
  }
  if (!host.style.height && !authorStyleSetsHeight(host)) {
    host.style.height = '100%';
  }
  if (!host.style.position || host.style.position === 'static') {
    host.style.position = 'relative';
  }
}

function authorStyleSetsHeight(el: HTMLElement): boolean {
  const sheets = el.ownerDocument.styleSheets;
  for (let i = 0; i < sheets.length; i += 1) {
    let rules: CSSRuleList;
    try {
      rules = sheets[i].cssRules;
    } catch {
      continue;
    }
    if (rulesDeclareHeight(el, rules)) return true;
  }
  return false;
}

function rulesDeclareHeight(el: HTMLElement, rules: CSSRuleList): boolean {
  for (let i = 0; i < rules.length; i += 1) {
    const rule = rules[i];
    if (rule instanceof CSSMediaRule || rule instanceof CSSSupportsRule) {
      if (rulesDeclareHeight(el, rule.cssRules)) return true;
      continue;
    }
    if (!(rule instanceof CSSStyleRule)) continue;
    const height = rule.style.getPropertyValue('height').trim();
    if (!height || height === 'auto') continue;
    try {
      if (el.matches(rule.selectorText)) return true;
    } catch {
      // Selector the browser cannot match.
    }
  }
  return false;
}

export function measureMapHostLayout(host: HTMLElement): { width: number; height: number } {
  const self = host.getBoundingClientRect();
  if (self.width > 0 && self.height > 0) {
    return { width: self.width, height: self.height };
  }
  let node: HTMLElement | null = host.parentElement;
  for (let depth = 0; depth < 4 && node; depth += 1) {
    const rect = node.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return { width: rect.width, height: rect.height };
    }
    node = node.parentElement;
  }
  return { width: self.width, height: self.height };
}

export function applyMapHostLayoutFromAncestors(host: HTMLElement): void {
  const self = host.getBoundingClientRect();
  if (self.width > 0 && self.height > 0) return;
  const { width, height } = measureMapHostLayout(host);
  if (width <= 0 || height <= 0) return;
  host.style.display = host.style.display || 'block';
  host.style.width = '100%';
  host.style.height = '100%';
  host.style.minHeight = `${height}px`;
}