// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import {
  buildPopupContent,
  buildPopupContentGeneric,
} from '../../../components/elements/popup/popup-content';

describe('Popup content builders', () => {
  it('decodes HTML entities for display text (e.g. &amp;)', () => {
    const el = buildPopupContent('T-Mobile Granite St &amp East Ave', {
      city: 'Las &amp; Vegas',
      state: 'NV',
      'id:external-ref': '123 &amp; 456',
    });

    const title = el.querySelector('.waystone-popup-title');
    expect(title?.textContent).toBe('T-Mobile Granite St & East Ave');

    const address = el.querySelector('.waystone-popup-address');
    expect(address?.textContent).toBe('Las & Vegas, NV');

    const tags = Array.from(el.querySelectorAll('.waystone-popup-tag')).map((t) => t.textContent);
    expect(tags).toContain('123 & 456');
  });

  it('renders a visible listing link for url popups', () => {
    const el = buildPopupContent('54 Ashland St', {
      url: 'https://www.zillow.com/homes/54-Ashland-St-Newburyport-MA-01950_rb/',
    });
    const link = el.querySelector('.waystone-popup-action--listing');
    expect(link?.getAttribute('href')).toContain('zillow.com');
    expect(link?.getAttribute('title')).toBe('View on Zillow');
    expect(link?.textContent).toContain('View on Zillow');
    expect(link?.querySelector('svg')).toBeTruthy();
    const titleLink = el.querySelector('.waystone-popup-title-link');
    expect(titleLink?.getAttribute('href')).toContain('zillow.com');
  });

  it('decodes numeric entities (e.g. &#x27;) in generic popup tags', () => {
    const el = buildPopupContentGeneric({
      headline: 'Site O&#x27;Dneal &amp; Sons',
      tags: [{ label: 'Name', value: 'Louis O&#x27;Dneal &amp; Co' }],
    });

    const title = el.querySelector('.waystone-popup-title');
    expect(title?.textContent).toContain("Site O'Dneal & Sons");

    const tag = el.querySelector('.waystone-popup-tag');
    expect(tag?.textContent).toContain("Louis O'Dnea");
    expect(tag?.textContent).toContain('…');
    expect(tag?.getAttribute('title')).toBe("Louis O'Dneal & Co");
  });
});
