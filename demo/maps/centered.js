import { setupMapsDemo } from '../shared/bootstrap-maps.js';

await setupMapsDemo({
  elements: ['point', 'polygon', 'navigation-control'],
});

const mapA = document.getElementById('provider-map-a');
const mapB = document.getElementById('provider-map-b');
const statusElements = document.querySelectorAll('.provider-status');
const headingElements = document.querySelectorAll('.map-card h3');

function applyProvider(provider) {
  document.querySelectorAll('.provider-rail button').forEach((button) => {
    button.classList.toggle('active', button.dataset.provider === provider);
  });

  for (const mapElement of [mapA, mapB]) {
    if (!mapElement) continue;
    mapElement.removeAttribute('map-style');
    mapElement.removeAttribute('style-url');

    if (provider === 'openmaps') {
      mapElement.setAttribute('provider', 'protomaps');
    } else if (provider === 'protomaps') {
      mapElement.setAttribute('provider', 'protomaps');
    } else if (provider === 'maptiler') {
      mapElement.setAttribute('provider', 'maptiler');
      mapElement.setAttribute('map-style', 'dataviz');
    } else if (provider === 'mapbox') {
      mapElement.setAttribute('provider', 'mapbox');
      mapElement.setAttribute('map-style', 'light');
    }
  }

  if (provider === 'openmaps') {
    headingElements[0]?.replaceChildren(document.createTextNode('Open Maps A'));
    headingElements[1]?.replaceChildren(document.createTextNode('Open Maps B'));
    statusElements.forEach((element) => element.replaceChildren(document.createTextNode('OpenFreeMap')));
  } else if (provider === 'protomaps') {
    headingElements[0]?.replaceChildren(document.createTextNode('Protomaps A'));
    headingElements[1]?.replaceChildren(document.createTextNode('Protomaps B'));
    statusElements.forEach((element) => element.replaceChildren(document.createTextNode('Protomaps provider')));
  } else if (provider === 'maptiler') {
    headingElements[0]?.replaceChildren(document.createTextNode('MapTiler A'));
    headingElements[1]?.replaceChildren(document.createTextNode('MapTiler B'));
    statusElements.forEach((element) => element.replaceChildren(document.createTextNode('Requires MAPTILER_KEY')));
  } else if (provider === 'mapbox') {
    headingElements[0]?.replaceChildren(document.createTextNode('Mapbox A'));
    headingElements[1]?.replaceChildren(document.createTextNode('Mapbox B'));
    statusElements.forEach((element) => element.replaceChildren(document.createTextNode('Requires MAPBOX_TOKEN')));
  }
}

document.querySelectorAll('.provider-rail button').forEach((button) => {
  button.addEventListener('click', () => {
    applyProvider(button.dataset.provider);
  });
});
