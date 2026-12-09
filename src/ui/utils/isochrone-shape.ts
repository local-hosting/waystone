import type { IsochroneDrawParams } from '@local-hosting/waystone/core/isochrone';
import { parseIsochroneDrawParams } from '@local-hosting/waystone/core/isochrone';
import type { IsochroneElement } from '../components/elements/isochrone/isochrone';

export type IsochroneElementFilter = {
  visible?: boolean;
  selection?: boolean;
  dataAttribute?: { key: string; value: string };
};

export type IsochroneMapHost = HTMLElement & {
  whenStyleReady?: (timeout?: number) => Promise<void>;
  getOneIsochrone?: (filter: IsochroneElementFilter) => IsochroneElement | undefined;
  removeIsochrones?: (filter?: Pick<IsochroneElementFilter, 'selection' | 'visible'>) => void;
};

export type PaintIsochroneElementOptions = {
  reuseFilter?: IsochroneElementFilter;
  attributes?: Record<string, string>;
};

let registrationPromise: Promise<void> | null = null;

export function ensureIsochroneElementRegistered(): Promise<void> {
  if (typeof customElements === 'undefined') {
    return Promise.reject(new Error('Isochrone elements require a browser customElements registry'));
  }
  if (customElements.get('ws-isochrone')) return Promise.resolve();
  if (!registrationPromise) {
    registrationPromise = import('../components/elements/isochrone/isochrone')
      .then(() => {
        if (!customElements.get('ws-isochrone')) {
          throw new Error('Waystone failed to register the ws-isochrone element');
        }
      })
      .catch((error: unknown) => {
        registrationPromise = null;
        throw error;
      });
  }
  return registrationPromise;
}

function attributesFromParams(params: IsochroneDrawParams): Record<string, string> {
  const attributes: Record<string, string> = {
    lat: String(params.lat),
    lng: String(params.lng),
    time: String(params.time),
    mode: params.mode,
    render: params.render,
    'source-id': params.sourceId,
    visible: 'true',
  };
  if (params.render === 'h3') {
    attributes['h3-resolution'] = String(params.h3Resolution);
  }
  if (params.beforeLayer) attributes['before-layer'] = params.beforeLayer;
  if (params.color) attributes.color = params.color;
  if (params.opacity) attributes.opacity = params.opacity;
  if (params.strokeWidth !== undefined) attributes['stroke-width'] = params.strokeWidth;
  if (params.strokeColor) attributes['stroke-color'] = params.strokeColor;
  return attributes;
}

export async function paintIsochroneElement(
  mapHost: IsochroneMapHost,
  rawParams: unknown,
  options: PaintIsochroneElementOptions = {},
): Promise<IsochroneElement> {
  const params = parseIsochroneDrawParams(rawParams);
  await ensureIsochroneElementRegistered();

  const ElementConstructor = customElements.get('ws-isochrone');
  if (!ElementConstructor) {
    throw new Error('Waystone failed to register the ws-isochrone element');
  }
  const element =
    (options.reuseFilter ? mapHost.getOneIsochrone?.(options.reuseFilter) : undefined) ??
    (new ElementConstructor() as IsochroneElement);

  for (const [name, value] of Object.entries(attributesFromParams(params))) {
    element.setAttribute(name, value);
  }
  for (const [name, value] of Object.entries(options.attributes ?? {})) {
    element.setAttribute(name, value);
  }
  element.show();
  if (!element.isConnected) mapHost.appendChild(element);
  if (params.data) element.setData(params.data);
  return element;
}

export function clearIsochroneElements(
  mapHost: IsochroneMapHost,
  filter?: Pick<IsochroneElementFilter, 'selection' | 'visible'>,
): void {
  mapHost.removeIsochrones?.(filter);
}
