import { createMapRuntime } from '../../src/core/utils/map-runtime/index.ts';
import {
  applyPlaceSuggestion,
  suggestPlaceLabels,
} from '../../src/core/utils/suggest-place-labels.ts';
import {
  McpFeatureRegistry,
  WaystoneMcpServer,
  createWaystoneMapMcpPlugin,
  createWaystoneReplayMcpPlugin,
} from '../../src/mcp/src/index.ts';

const chatPlaces = [
  { label: 'New York', queries: ['new york', 'nyc'], center: [-74.006, 40.7128], zoom: 12 },
  { label: 'Seattle', queries: ['seattle'], center: [-122.3321, 47.6062], zoom: 12 },
  { label: 'Denver', queries: ['denver'], center: [-104.9903, 39.7392], zoom: 12 },
  { label: 'San Francisco', queries: ['san francisco'], center: [-122.4194, 37.7749], zoom: 12 },
  { label: 'Brooklyn', queries: ['brooklyn'], center: [-73.9442, 40.6782], zoom: 13 },
  { label: 'Brooklyn Bridge', queries: ['brooklyn bridge'], center: [-73.9969, 40.7061], zoom: 15 },
  { label: 'SoHo', queries: ['soho'], center: [-74.0006, 40.7233], zoom: 15 },
];

const presets = Object.fromEntries(
  chatPlaces.flatMap((place) => place.queries.map((query) => [query, place])),
);

function findPreset(text) {
  let best = null;
  let bestLength = 0;
  for (const [key, preset] of Object.entries(presets)) {
    if (text.includes(key) && key.length > bestLength) {
      best = preset;
      bestLength = key.length;
    }
  }
  if (best) return best;
  const [hit] = suggestPlaceLabels(text, chatPlaces, 1);
  if (!hit) return null;
  return chatPlaces.find((place) => place.label === hit.label) ?? null;
}

export function createMcpChatController({
  mapElement,
  messagesElement,
  formElement,
  inputElement,
  onThemeChange,
  onSelectionChange,
  onIdea,
  getReplay,
}) {
  const runtime = createMapRuntime({
    document: {
      id: 'main',
      camera: {
        center: [-74.006, 40.7128],
        zoom: 11,
        pitch: 0,
        bearing: 0,
      },
      theme: 'light',
      layers: {},
      sources: {},
    },
    mode: 'ui',
    provider: 'open-maps',
    providers: [
      'open-maps',
      'protomaps',
      'carto',
      'osm',
      'overture',
      'stadia',
      'esri',
      'here',
      'tomtom',
      'azure',
      'maptiler',
      'mapbox',
    ].map((id) => ({
      id,
      capabilities: ['camera', 'selection', 'layers', 'sources', 'terrain', 'controls'],
    })),
  });

  let liveMap = null;

  runtime.attachView({
    apply: async (document, change) => {
      if (change?.event.source === 'sync') return;
      const map = liveMap;
      const patch = change?.event.patch;
      if (
        patch?.provider
        && change?.event.source !== 'ui'
        && typeof mapElement.setProvider === 'function'
      ) {
        await mapElement.setProvider(patch.provider);
      }
      if (map && patch && typeof patch === 'object') {
        if (patch.type === 'camera.set' || patch.type === 'camera.fitBounds') {
          if (patch.type === 'camera.set' && patch.immediate) {
            map.jumpTo({
              center: document.camera.center,
              zoom: document.camera.zoom,
              pitch: document.camera.pitch,
              bearing: document.camera.bearing,
            });
          } else {
            map.easeTo({
              center: document.camera.center,
              zoom: document.camera.zoom,
              pitch: document.camera.pitch,
              bearing: document.camera.bearing,
              duration: patch.type === 'camera.fitBounds' ? 800 : 400,
              essential: true,
            });
          }
        }
      }

      const undone = change?.event.type === 'map.undo';

      if (patch?.type === 'theme.set' || undone) {
        applyTheme(document.theme);
      }

      if (undone) {
        map?.easeTo({
          center: document.camera.center,
          zoom: document.camera.zoom,
          pitch: document.camera.pitch,
          bearing: document.camera.bearing,
          duration: 400,
          essential: true,
        });
      }

      if (
        patch?.type === 'selection.set'
        || patch?.type === 'selection.clear'
        || undone
      ) {
        if (typeof onSelectionChange === 'function') {
          onSelectionChange(document.selection ?? null);
        }
      }
    },
  });

  function applyTheme(themeName) {
    if (!themeName) return;
    if (typeof onThemeChange === 'function') {
      onThemeChange(themeName);
      return;
    }
    if (mapElement.getAttribute('theme') === themeName) return;
    if (typeof mapElement.setTheme === 'function') {
      mapElement.setTheme(themeName);
    } else {
      mapElement.setAttribute('theme', themeName);
    }
  }

  function resolveLiveMap() {
    liveMap = typeof mapElement.getMap === 'function' ? mapElement.getMap() : null;
    if (!liveMap) return false;
    return true;
  }

  mapElement.addEventListener('ws-map-ready', resolveLiveMap);
  if (!resolveLiveMap()) {
    const resolveTimer = window.setInterval(() => {
      if (resolveLiveMap()) window.clearInterval(resolveTimer);
    }, 250);
  }

  const registry = new McpFeatureRegistry();
  registry.register(createWaystoneMapMcpPlugin({
    getRuntime: (mapId) => mapId === 'main' ? runtime : null,
  }));
  registry.register(createWaystoneReplayMcpPlugin({
    getReplay: (mapId) => {
      if (mapId !== 'main' || typeof getReplay !== 'function') return null;
      return getReplay(mapId);
    },
  }));

  const server = new WaystoneMcpServer(registry);
  let requestId = 0;

  function notifyIdea(phase, idea, subject) {
    if (typeof onIdea !== 'function') return;
    onIdea(phase, idea, subject);
  }

  function commandIdea(normalized) {
    if (normalized.includes('fit') && normalized.includes('us')) return { idea: 'fit', subject: 'region' };
    if (normalized.startsWith('tm2.') || normalized.startsWith('tm3.') || normalized.startsWith('tm4.') || normalized.startsWith('{')) {
      return { idea: 'load' };
    }
    if (normalized === 'record' || normalized.startsWith('record')) return { idea: 'record' };
    if (normalized === 'stop' || normalized.startsWith('stop')) return { idea: 'stop' };
    if (normalized === 'play' || normalized.startsWith('play')) return { idea: 'play' };
    if (normalized.includes('undo')) return { idea: 'undo' };
    if (normalized.includes('clear') && normalized.includes('selection')) return { idea: 'clear', subject: 'selection' };
    if (normalized.includes('select')) {
      return { idea: 'select', subject: findPreset(normalized) ? 'place' : 'unknown-place' };
    }
    if (normalized.includes('dark')) return { idea: 'theme', subject: 'dark' };
    if (normalized.includes('light')) return { idea: 'theme', subject: 'light' };
    if (normalized.includes('zoom') && /\d+/.test(normalized)) return { idea: 'zoom' };
    if (findPreset(normalized)) return { idea: 'move', subject: 'place' };
    if (normalized.includes('move') || normalized.includes('go')) return { idea: 'move', subject: 'unknown-place' };
    return { idea: 'unknown' };
  }

  function replyIdea(toolName) {
    switch (toolName) {
      case 'map.setCamera':
        return 'camera';
      case 'map.fitBounds':
        return 'bounds';
      case 'map.select':
        return 'selection';
      case 'map.clearSelection':
        return 'clear';
      case 'map.setTheme':
        return 'theme';
      case 'map.undo':
        return 'undo';
      case 'map.replay.record':
        return 'record';
      case 'map.replay.stop':
        return 'stop';
      case 'map.replay.play':
        return 'play';
      case 'map.replay.pause':
        return 'pause';
      case 'map.replay.read':
        return 'read';
      case 'map.replay.load':
        return 'load';
      default:
        return 'unknown';
    }
  }

  function appendMessage(role, text) {
    const message = document.createElement('div');
    message.className = `ws-chat-message ${role}`;
    const shown = text.length > 240 ? `${text.slice(0, 240)}…` : text;
    message.textContent = shown;
    messagesElement.append(message);
    messagesElement.scrollTop = messagesElement.scrollHeight;
  }

  async function callTool(name, argumentsValue) {
    return server.handle({
      jsonrpc: '2.0',
      id: ++requestId,
      method: 'tools/call',
      params: {
        name,
        arguments: {
          mapId: 'main',
          correlationId: `demo-chat-${requestId}`,
          ...argumentsValue,
        },
      },
    });
  }

  async function runCommand(rawText) {
    const text = rawText.trim();
    if (!text) return;

    hideSuggestions();
    appendMessage('user', text);
    inputElement.value = '';

    const normalized = text.toLowerCase();
    const idea = commandIdea(normalized);
    notifyIdea('ask', idea.idea, idea.subject);
    let toolName;
    let argumentsValue = {};

    if (text.startsWith('tm2.') || text.startsWith('tm3.') || text.startsWith('tm4.') || text.startsWith('{')) {
      toolName = 'map.replay.load';
      argumentsValue = { encoding: text };
    } else if (normalized === 'record' || normalized.startsWith('record')) {
      toolName = 'map.replay.record';
    } else if (normalized === 'stop' || normalized.startsWith('stop')) {
      toolName = 'map.replay.stop';
    } else if (normalized === 'play' || normalized.startsWith('play')) {
      toolName = 'map.replay.play';
    } else if (normalized.includes('fit') && normalized.includes('us')) {
      toolName = 'map.fitBounds';
      argumentsValue = { bounds: [-125.0, 24.5, -66.5, 49.5], padding: 48 };
    } else if (normalized.includes('undo')) {
      toolName = 'map.undo';
    } else if (normalized.includes('clear') && normalized.includes('selection')) {
      toolName = 'map.clearSelection';
    } else if (normalized.includes('select')) {
      const preset = findPreset(normalized);
      if (!preset) {
        appendMessage('tool', 'Selection needs a known place: New York, Seattle, Denver, or San Francisco.');
        notifyIdea('reply', 'rejected', idea.idea);
        return;
      }
      toolName = 'map.select';
      argumentsValue = {
        selection: {
          id: preset.label.toLowerCase().replaceAll(' ', '-'),
          kind: 'place',
          coordinates: preset.center,
          properties: { name: preset.label },
        },
      };
    } else if (normalized.includes('dark')) {
      toolName = 'map.setTheme';
      argumentsValue = { theme: 'dark' };
    } else if (normalized.includes('light')) {
      toolName = 'map.setTheme';
      argumentsValue = { theme: 'light' };
    } else if (normalized.includes('zoom') && /\d+/.test(normalized)) {
      const zoom = Number(normalized.match(/(\d+(?:\.\d+)?)/)?.[1]);
      const preset = findPreset(normalized);
      toolName = 'map.setCamera';
      argumentsValue = {
        center: preset?.center ?? runtime.getSnapshot().camera.center,
        zoom,
        pitch: runtime.getSnapshot().camera.pitch,
        bearing: runtime.getSnapshot().camera.bearing,
        immediate: false,
      };
    } else {
      const preset = findPreset(normalized);
      if (preset) {
        toolName = 'map.setCamera';
        argumentsValue = {
          center: preset.center,
          zoom: preset.zoom,
          pitch: 0,
          bearing: 0,
          immediate: false,
        };
      } else if (normalized.includes('move') || normalized.includes('go')) {
        appendMessage('tool', 'Try a preset place: New York, Seattle, Denver, or San Francisco.');
        notifyIdea('reply', 'rejected', idea.idea);
        return;
      } else {
        appendMessage('tool', 'Unknown command. Try “move to Seattle”, “fit the US”, “dark theme”, or “undo”.');
        notifyIdea('reply', 'rejected', idea.idea);
        return;
      }
    }

    try {
      const response = await callTool(toolName, argumentsValue);
      const text = response.content?.[0]?.text ?? JSON.stringify(response);
      appendMessage('tool', `${toolName}\n${text}`);
      notifyIdea('reply', replyIdea(toolName));
    } catch (error) {
      appendMessage('tool', error instanceof Error ? error.message : String(error));
      notifyIdea('reply', 'rejected', idea.idea);
    }
  }

  const suggestElement = formElement.querySelector('#ws-chat-suggest');
  let suggestions = [];
  let activeSuggestion = 0;

  function hideSuggestions() {
    suggestions = [];
    activeSuggestion = 0;
    if (!suggestElement) return;
    suggestElement.hidden = true;
    suggestElement.replaceChildren();
    inputElement.setAttribute('aria-expanded', 'false');
    inputElement.removeAttribute('aria-activedescendant');
  }

  function renderSuggestions() {
    if (!suggestElement) return;
    suggestElement.replaceChildren();
    if (suggestions.length === 0) {
      hideSuggestions();
      return;
    }
    suggestions.forEach((suggestion, index) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.id = `ws-chat-suggest-${index}`;
      button.setAttribute('role', 'option');
      button.setAttribute('aria-selected', index === activeSuggestion ? 'true' : 'false');
      button.textContent = suggestion.label;
      button.addEventListener('mousedown', (event) => {
        event.preventDefault();
      });
      button.addEventListener('click', () => {
        acceptSuggestion(index);
      });
      item.append(button);
      suggestElement.append(item);
    });
    suggestElement.hidden = false;
    inputElement.setAttribute('aria-expanded', 'true');
    inputElement.setAttribute('aria-activedescendant', `ws-chat-suggest-${activeSuggestion}`);
  }

  function refreshSuggestions() {
    suggestions = suggestPlaceLabels(inputElement.value, chatPlaces);
    activeSuggestion = 0;
    renderSuggestions();
  }

  function acceptSuggestion(index) {
    const suggestion = suggestions[index];
    if (!suggestion) return;
    inputElement.value = applyPlaceSuggestion(
      inputElement.value,
      suggestion.label,
      suggestion.fragment,
    );
    inputElement.focus();
    refreshSuggestions();
  }

  inputElement.addEventListener('input', refreshSuggestions);
  inputElement.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      hideSuggestions();
      return;
    }
    if (suggestions.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      activeSuggestion = (activeSuggestion + 1) % suggestions.length;
      renderSuggestions();
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      activeSuggestion = (activeSuggestion - 1 + suggestions.length) % suggestions.length;
      renderSuggestions();
      return;
    }
    if (event.key !== 'Enter') return;
    const suggestion = suggestions[activeSuggestion];
    if (!suggestion) return;
    const next = applyPlaceSuggestion(inputElement.value, suggestion.label, suggestion.fragment);
    if (next.toLowerCase() === inputElement.value.trim().toLowerCase()) return;
    event.preventDefault();
    inputElement.value = next;
    refreshSuggestions();
  });

  formElement.addEventListener('submit', (event) => {
    event.preventDefault();
    hideSuggestions();
    void runCommand(inputElement.value);
  });

  document.querySelectorAll('[data-command]').forEach((button) => {
    button.addEventListener('click', () => {
      void runCommand(button.dataset.command ?? '');
    });
  });

  return {
    runtime,
    getLiveMap: () => liveMap,
    runCommand,
    callTool,
    setActiveProvider(providerId) {
      if (runtime.getSnapshot().provider === providerId) return Promise.resolve();
      return runtime.setProvider(providerId, { source: 'ui' });
    },
    syncCamera(camera, immediate = false, source = 'ui') {
      return runtime.execute({
        type: 'camera.set',
        camera: {
          center: [camera.lng, camera.lat],
          zoom: camera.zoom,
          pitch: camera.pitch ?? 0,
          bearing: camera.bearing ?? 0,
        },
        immediate,
      }, {
        source,
        correlationId: 'demo-live-camera-sync',
      });
    },
  };
}
