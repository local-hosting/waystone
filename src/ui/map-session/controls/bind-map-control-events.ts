import { waystoneNotify } from '@local-hosting/waystone/core';
import { onWsMapEvent } from '../../utils/map-surface/map-element-on';
import type { WsMapClickDetail } from '../../utils/map-surface/map-semantic-events';

const controlLog = waystoneNotify('map');

export type MapControlActionDetail = {
  id: string;
};

export type MapControlToggleDetail = {
  toggle: string;
  enabled: boolean;
};

export type MapControlPointDetail = {
  lngLat?: { lng: number; lat: number };
};

export type BindMapControlEventsOptions = {
  element: HTMLElement;
  onAction?: (detail: MapControlActionDetail) => void;
  onToggle?: (detail: MapControlToggleDetail) => void;
  onClick?: (detail: WsMapClickDetail) => void;
  onLayerClick?: (detail: MapControlPointDetail) => void;
};

function isActionDetail(value: unknown): value is MapControlActionDetail {
  return Boolean(
    value
    && typeof value === 'object'
    && typeof (value as MapControlActionDetail).id === 'string',
  );
}

function pointFields(
  lngLat?: { lng: number; lat: number },
): Record<string, unknown> | undefined {
  if (!lngLat || !Number.isFinite(lngLat.lng) || !Number.isFinite(lngLat.lat)) return undefined;
  return { lng: lngLat.lng, lat: lngLat.lat };
}

function isToggleDetail(value: unknown): value is MapControlToggleDetail {
  return Boolean(
    value
    && typeof value === 'object'
    && typeof (value as MapControlToggleDetail).toggle === 'string'
    && typeof (value as MapControlToggleDetail).enabled === 'boolean',
  );
}

/**
 * Subscribe a host to map chrome and click events.
 * Callbacks are app-owned: a host may update a map session, call MCP, or both.
 * Control events bubble, so this stays attached when the buttons are recreated.
 */
export function bindMapControlEvents(options: BindMapControlEventsOptions): () => void {
  const { element, onAction, onToggle, onClick, onLayerClick } = options;

  const handleAction = (event: Event): void => {
    const detail = (event as CustomEvent).detail;
    if (!isActionDetail(detail)) return;
    controlLog.event('map.control.action', { id: detail.id });
    onAction?.(detail);
  };

  const handleToggle = (event: Event): void => {
    const detail = (event as CustomEvent).detail;
    if (!isToggleDetail(detail)) return;
    controlLog.event('map.control.toggle', { toggle: detail.toggle, enabled: detail.enabled });
    onToggle?.(detail);
  };

  const handleLayerClick = (event: Event): void => {
    const detail = (event as CustomEvent<MapControlPointDetail>).detail ?? {};
    controlLog.event('map.layer.click', pointFields(detail.lngLat));
    onLayerClick?.(detail);
  };

  element.addEventListener('action', handleAction);
  element.addEventListener('change', handleToggle);
  element.addEventListener('ws-layer-click', handleLayerClick);
  const unbindClick = onWsMapEvent(element, 'click', (detail) => {
    controlLog.event('map.click', pointFields(detail.lngLat));
    onClick?.(detail);
  });

  return () => {
    element.removeEventListener('action', handleAction);
    element.removeEventListener('change', handleToggle);
    element.removeEventListener('ws-layer-click', handleLayerClick);
    unbindClick();
  };
}
