import { isSameMapCamera, type MapCamera, type MapCameraMotion } from '../camera';
import type { ViewportBounds } from '../viewport';
import { calculateFitBoundsViewport } from '../bounds/fit-viewport';

export type MapRuntimeMode = 'headless' | 'ui';
export type MapEventSource = 'headless' | 'ui' | 'mcp' | 'url' | 'persistence' | 'provider' | 'sync';
export type MapCapability =
  | 'camera'
  | 'viewport'
  | 'selection'
  | 'layers'
  | 'sources'
  | 'markers'
  | 'popups'
  | 'terrain'
  | 'controls'
  | 'routing'
  | 'isochrone';

export type MapLayerDocument = {
  id: string;
  visible: boolean;
  type?: string;
  sourceId?: string;
  paint?: Record<string, unknown>;
  layout?: Record<string, unknown>;
  beforeId?: string;
  [key: string]: unknown;
};

export type MapSourceDocument = {
  id: string;
  type: string;
  data?: unknown;
  [key: string]: unknown;
};

export type MapSelection = {
  id: string;
  kind?: string;
  coordinates?: [number, number];
  properties?: Record<string, unknown>;
};

export type MapDocument = {
  id: string;
  camera: MapCamera;
  provider?: string;
  theme?: 'light' | 'dark' | string;
  viewport?: ViewportBounds;
  selection?: MapSelection | null;
  layers: Record<string, MapLayerDocument>;
  sources: Record<string, MapSourceDocument>;
  metadata?: Record<string, unknown>;
};

export type MapCommand =
  | {
      type: 'camera.set';
      camera: MapCamera;
      immediate?: boolean;
      duration?: number;
      easing?: MapCameraMotion;
    }
  | { type: 'camera.fitBounds'; bounds: [number, number, number, number]; padding?: number; immediate?: boolean }
  | { type: 'selection.set'; selection: MapSelection | null }
  | { type: 'selection.clear' }
  | { type: 'layer.setVisibility'; id: string; visible: boolean }
  | { type: 'layer.upsert'; layer: MapLayerDocument }
  | { type: 'layer.remove'; id: string }
  | { type: 'source.upsert'; source: MapSourceDocument }
  | { type: 'source.remove'; id: string }
  | { type: 'theme.set'; theme: 'light' | 'dark' | string }
  | { type: 'provider.set'; provider: string };

export type MapEvent = {
  id: number;
  type: string;
  mapId: string;
  source: MapEventSource;
  timestamp: number;
  correlationId?: string;
  before?: MapDocument;
  after?: MapDocument;
  patch?: unknown;
};

export type MapChange = {
  event: MapEvent;
  document: MapDocument;
  undo?: MapCommand;
};

export type MapEventFilter = (event: MapEvent) => boolean;
export type MapEventListener = (event: MapEvent) => void;

export type MapViewAdapter = {
  apply: (document: MapDocument, change?: MapChange) => void | Promise<void>;
  readCamera?: () => MapCamera | null;
  readViewport?: () => ViewportBounds | null;
};

export type MapProviderAdapter = {
  id: string;
  capabilities: readonly MapCapability[];
  view?: MapViewAdapter;
};

export type MapRuntimeOptions = {
  document: MapDocument;
  mode?: MapRuntimeMode;
  provider?: string;
  providers?: readonly MapProviderAdapter[];
  viewportSize?: { width: number; height: number };
};

export class MapCapabilityError extends Error {
  constructor(
    public readonly provider: string,
    public readonly capability: MapCapability,
  ) {
    super(`Map provider "${provider}" does not support capability "${capability}"`);
    this.name = 'MapCapabilityError';
  }
}

function cloneDocument(document: MapDocument): MapDocument {
  if (typeof structuredClone === 'function') {
    return structuredClone(document);
  }
  return JSON.parse(JSON.stringify(document)) as MapDocument;
}

function validCamera(camera: MapCamera): boolean {
  const [lng, lat] = camera.center;
  return (
    typeof lng === 'number' &&
    typeof lat === 'number' &&
    Number.isFinite(lng) &&
    Number.isFinite(lat) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    Number.isFinite(camera.zoom) &&
    Number.isFinite(camera.pitch) &&
    Number.isFinite(camera.bearing)
  );
}

export class MapRuntime {
  readonly mode: MapRuntimeMode;
  private document: MapDocument;
  private readonly viewportSize: { width: number; height: number };
  private readonly providers = new Map<string, MapProviderAdapter>();
  private view: MapViewAdapter | null = null;
  private listeners = new Set<MapEventListener>();
  private eventSequence = 0;
  private undoStack: MapDocument[] = [];

  constructor(options: MapRuntimeOptions) {
    this.mode = options.mode ?? 'headless';
    this.viewportSize = options.viewportSize ?? { width: 1024, height: 768 };
    this.document = cloneDocument(options.document);
    if (options.provider) this.document.provider = options.provider;
    for (const provider of options.providers ?? []) {
      this.providers.set(provider.id, provider);
    }
  }

  registerProvider(provider: MapProviderAdapter): void {
    this.providers.set(provider.id, provider);
  }

  unregisterProvider(providerId: string): void {
    this.providers.delete(providerId);
  }

  getProvider(providerId = this.document.provider): MapProviderAdapter | null {
    if (!providerId) return null;
    return this.providers.get(providerId) ?? null;
  }

  supports(capability: MapCapability, providerId = this.document.provider): boolean {
    if (!providerId) return true;
    const provider = this.getProvider(providerId);
    return provider ? provider.capabilities.includes(capability) : false;
  }

  attachView(view: MapViewAdapter): void {
    this.view = view;
  }

  detachView(): void {
    this.view = null;
  }

  getSnapshot(): MapDocument {
    return cloneDocument(this.document);
  }

  subscribe(listener: MapEventListener, filter?: MapEventFilter): () => void {
    const wrapped: MapEventListener = filter ? (event) => {
      if (filter(event)) listener(event);
    } : listener;
    this.listeners.add(wrapped);
    return () => this.listeners.delete(wrapped);
  }

  private emit(
    type: string,
    before: MapDocument,
    after: MapDocument,
    patch: unknown,
    source: MapEventSource,
    correlationId?: string,
  ): MapEvent {
    const event: MapEvent = {
      id: ++this.eventSequence,
      type,
      mapId: this.document.id,
      source,
      timestamp: Date.now(),
      correlationId,
      before,
      after,
      patch,
    };
    for (const listener of this.listeners) listener(event);
    return event;
  }

  private requireCapability(capability: MapCapability): void {
    if (!this.document.provider) return;
    if (!this.supports(capability)) {
      throw new MapCapabilityError(this.document.provider, capability);
    }
  }

  async execute(
    command: MapCommand,
    options: {
      source?: MapEventSource;
      correlationId?: string;
    } = {},
  ): Promise<MapChange> {
    const before = cloneDocument(this.document);
    const patch: unknown = command;
    let undo: MapCommand | undefined;

    switch (command.type) {
      case 'camera.set':
        this.requireCapability('camera');
        if (!validCamera(command.camera)) {
          throw new Error('Invalid map camera');
        }
        if (isSameMapCamera(before.camera, command.camera)) {
          return {
            event: {
              id: this.eventSequence,
              type: command.type,
              mapId: this.document.id,
              source: options.source ?? 'headless',
              timestamp: Date.now(),
              correlationId: options.correlationId,
              before,
              after: before,
              patch,
            },
            document: before,
          };
        }
        if (options.source === 'sync') {
          this.document.camera = structuredCloneSafe(command.camera);
          const after = cloneDocument(this.document);
          const event = this.emit(
            command.type,
            before,
            after,
            patch,
            'sync',
            options.correlationId,
          );
          await this.view?.apply(after, { event, document: after });
          return { event, document: after };
        }
        undo = { type: 'camera.set', camera: before.camera, immediate: true };
        this.document.camera = structuredCloneSafe(command.camera);
        break;
      case 'camera.fitBounds':
        this.requireCapability('camera');
        {
          const paddingFraction =
            typeof command.padding === 'number'
              ? Math.max(0, Math.min(0.25, command.padding / this.viewportSize.width))
              : 0.06;
          const fitted = calculateFitBoundsViewport(
            command.bounds,
            this.viewportSize.width,
            this.viewportSize.height,
            paddingFraction,
          );
          this.document.camera = {
            center: [fitted.lng, fitted.lat],
            zoom: fitted.zoom,
            pitch: command.immediate ? 0 : before.camera.pitch,
            bearing: before.camera.bearing,
            at: Date.now(),
          };
        }
        undo = { type: 'camera.set', camera: before.camera, immediate: true };
        break;
      case 'selection.set':
        this.requireCapability('selection');
        undo = {
          type: 'selection.set',
          selection: before.selection ?? null,
        };
        this.document.selection = command.selection;
        break;
      case 'selection.clear':
        this.requireCapability('selection');
        undo = {
          type: 'selection.set',
          selection: before.selection ?? null,
        };
        this.document.selection = null;
        break;
      case 'layer.setVisibility': {
        this.requireCapability('layers');
        const layer = this.document.layers[command.id];
        if (!layer) throw new Error(`Map layer "${command.id}" not found`);
        undo = { type: 'layer.setVisibility', id: command.id, visible: layer.visible };
        this.document.layers = {
          ...this.document.layers,
          [command.id]: { ...layer, visible: command.visible },
        };
        break;
      }
      case 'layer.upsert': {
        this.requireCapability('layers');
        const existing = this.document.layers[command.layer.id];
        undo = existing
          ? { type: 'layer.upsert', layer: existing }
          : { type: 'layer.remove', id: command.layer.id };
        this.document.layers = {
          ...this.document.layers,
          [command.layer.id]: structuredCloneSafe(command.layer),
        };
        break;
      }
      case 'layer.remove': {
        this.requireCapability('layers');
        const existing = this.document.layers[command.id];
        if (!existing) break;
        undo = { type: 'layer.upsert', layer: existing };
        const layers = { ...this.document.layers };
        delete layers[command.id];
        this.document.layers = layers;
        break;
      }
      case 'source.upsert': {
        this.requireCapability('sources');
        const existing = this.document.sources[command.source.id];
        undo = existing
          ? { type: 'source.upsert', source: existing }
          : { type: 'source.remove', id: command.source.id };
        this.document.sources = {
          ...this.document.sources,
          [command.source.id]: structuredCloneSafe(command.source),
        };
        break;
      }
      case 'source.remove': {
        this.requireCapability('sources');
        const existing = this.document.sources[command.id];
        if (!existing) break;
        undo = { type: 'source.upsert', source: existing };
        const sources = { ...this.document.sources };
        delete sources[command.id];
        this.document.sources = sources;
        break;
      }
      case 'theme.set':
        this.document.theme = command.theme;
        undo = { type: 'theme.set', theme: before.theme ?? 'light' };
        break;
      case 'provider.set':
        return this.setProvider(command.provider, options);
      default: {
        const unreachable: never = command;
        throw new Error(`Unknown map command: ${JSON.stringify(unreachable)}`);
      }
    }

    const after = cloneDocument(this.document);
    this.undoStack.push(before);
    if (this.undoStack.length > 100) this.undoStack.shift();

    const event = this.emit(
      command.type,
      before,
      after,
      patch,
      options.source ?? 'headless',
      options.correlationId,
    );
    await this.view?.apply(after, { event, document: after, undo });
    return { event, document: after, undo };
  }

  async setProvider(
    providerId: string,
    options: { source?: MapEventSource; correlationId?: string } = {},
  ): Promise<MapChange> {
    const provider = this.providers.get(providerId);
    if (!provider) {
      throw new Error(`Map provider "${providerId}" is not registered`);
    }
    const before = cloneDocument(this.document);
    this.document.provider = providerId;
    if (provider.view) this.view = provider.view;
    const after = cloneDocument(this.document);
    this.undoStack.push(before);
    if (this.undoStack.length > 100) this.undoStack.shift();
    const event = this.emit(
      'provider.set',
      before,
      after,
      { provider: providerId },
      options.source ?? 'headless',
      options.correlationId,
    );
    await this.view?.apply(after, { event, document: after });
    return {
      event,
      document: after,
      undo: { type: 'provider.set', provider: before.provider ?? 'none' },
    };
  }

  async undo(options: { source?: MapEventSource; correlationId?: string } = {}): Promise<MapDocument | null> {
    const previous = this.undoStack.pop();
    if (!previous) return null;
    const before = cloneDocument(this.document);
    this.document = cloneDocument(previous);
    const after = cloneDocument(this.document);
    const event = this.emit(
      'map.undo',
      before,
      after,
      null,
      options.source ?? 'headless',
      options.correlationId,
    );
    await this.view?.apply(after, { event, document: after });
    return after;
  }

  syncFromProvider(document: MapDocument, options: { source?: MapEventSource; correlationId?: string } = {}): MapChange {
    const before = cloneDocument(this.document);
    this.document = cloneDocument(document);
    this.document.provider = this.document.provider ?? before.provider;
    const after = cloneDocument(this.document);
    const event = this.emit(
      'map.provider.synced',
      before,
      after,
      null,
      options.source ?? 'provider',
      options.correlationId,
    );
    return { event, document: after };
  }
}

function structuredCloneSafe<T>(value: T): T {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createMapRuntime(options: MapRuntimeOptions): MapRuntime {
  return new MapRuntime(options);
}
