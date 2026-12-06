import { setupMapsDemo } from '../shared/bootstrap-maps.js';
import { mountDemoNavFromDocument } from '../shared/nav.js';
import { createMapRuntime } from '../../src/core/utils/map-runtime/index.ts';
import {
  McpFeatureRegistry,
  WaystoneMcpServer,
  createWaystoneMapMcpPlugin,
} from '../../src/mcp/src/index.ts';

mountDemoNavFromDocument();
await setupMapsDemo({ mountNav: false, useFullUi: true });

const mapElement = document.getElementById('mcp-chat-map');
const statusElement = document.getElementById('mcp-chat-map-status');
const messagesElement = document.getElementById('mcp-chat-messages');
const formElement = document.getElementById('mcp-chat-form');
const inputElement = document.getElementById('mcp-chat-input');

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
  provider: 'protomaps',
  providers: [{
  id: 'protomaps',
    capabilities: ['camera', 'selection', 'layers', 'sources', 'terrain', 'controls'],
  }],
});

let liveMap = null;

runtime.attachView({
  apply: async (document, change) => {
    const map = liveMap;
    const patch = change?.event.patch;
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

    if (patch?.type === 'theme.set') {
      if (typeof mapElement.setTheme === 'function') {
        mapElement.setTheme(document.theme);
      }
    }

    if (change?.event.type === 'map.undo') {
      map?.easeTo({
        center: document.camera.center,
        zoom: document.camera.zoom,
        pitch: document.camera.pitch,
        bearing: document.camera.bearing,
        duration: 400,
        essential: true,
      });
    }
  },
});

function resolveLiveMap() {
  liveMap = typeof mapElement.getMap === 'function' ? mapElement.getMap() : null;
  if (!liveMap) {
    return false;
  }
  statusElement.textContent =
    `${runtime.getSnapshot().camera.center.map((value) => value.toFixed(4)).join(', ')} · z${runtime.getSnapshot().camera.zoom.toFixed(2)} · light`;
  return true;
}

mapElement.addEventListener('gk-map-ready', resolveLiveMap);
if (!resolveLiveMap()) {
  const resolveTimer = window.setInterval(() => {
    if (resolveLiveMap()) window.clearInterval(resolveTimer);
  }, 250);
}

const registry = new McpFeatureRegistry();
registry.register(createWaystoneMapMcpPlugin({
  getRuntime: (mapId) => mapId === 'main' ? runtime : null,
}));

const server = new WaystoneMcpServer(registry);
let requestId = 0;

const presets = {
  'new york': { center: [-74.006, 40.7128], zoom: 12, label: 'New York' },
  nyc: { center: [-74.006, 40.7128], zoom: 12, label: 'New York' },
  seattle: { center: [-122.3321, 47.6062], zoom: 12, label: 'Seattle' },
  denver: { center: [-104.9903, 39.7392], zoom: 12, label: 'Denver' },
  'san francisco': { center: [-122.4194, 37.7749], zoom: 12, label: 'San Francisco' },
};

function appendMessage(role, text) {
  const message = document.createElement('div');
  message.className = `mcp-chat-message ${role}`;
  message.textContent = text;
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

function findPreset(text) {
  for (const [key, preset] of Object.entries(presets)) {
    if (text.includes(key)) return preset;
  }
  return null;
}

async function runCommand(rawText) {
  const text = rawText.trim();
  if (!text) return;

  appendMessage('user', text);
  inputElement.value = '';

  const normalized = text.toLowerCase();
  let toolName;
  let argumentsValue = {};

  if (normalized.includes('fit') && normalized.includes('us')) {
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
      return;
    } else {
      appendMessage('tool', 'Unknown command. Try “move to Seattle”, “fit the US”, “dark theme”, or “undo”.');
      return;
    }
  }

  try {
    const response = await callTool(toolName, argumentsValue);
    const text = response.content?.[0]?.text ?? JSON.stringify(response);
    appendMessage('tool', `${toolName}\n${text}`);
    const snapshot = runtime.getSnapshot();
    statusElement.textContent =
      `${snapshot.camera.center.map((value) => value.toFixed(4)).join(', ')} · z${snapshot.camera.zoom.toFixed(2)} · ${snapshot.theme ?? 'light'}`;
  } catch (error) {
    appendMessage('tool', error instanceof Error ? error.message : String(error));
  }
}

formElement.addEventListener('submit', (event) => {
  event.preventDefault();
  void runCommand(inputElement.value);
});

document.querySelectorAll('[data-command]').forEach((button) => {
  button.addEventListener('click', () => {
    void runCommand(button.dataset.command ?? '');
  });
});
