/**
 * @waystone - Geospatial utility toolkit
 *
 * A functional, curried geospatial utility library for browser and Node.js
 */

// Types
export type {
  Coordinate,
  LatLon,
  LonLat,
  Polygon,
  MultiPolygon,
  LineString,
  MultiLineString,
  MultiPoint,
  GeometryCollection,
  Geometry,
  Feature,
  FeatureCollection,
  Position,
  BBox,
  Bounds,
  CoordinateObject,
  LatitudeLongitudeObject,
  CoordinateInput,
  GeohashPoint,
  GeohashArea,
  H3Point,
  H3Area,
  SpatialIndex,
  CatalogIdentity,
  CountryCode,
  CountyFips,
  DMA,
  DmaSlug,
  GeoIdentity,
  GeoPoint,
  GeoRef,
  GeoRefInput,
  ConvertOutput,
  MacroRegion,
  PlaceKey,
  StateCode,
  ZipCode,
} from './types';

export { GeoKind } from './types';

// Constants
export {
  EARTH_RADIUS_METERS,
  EARTH_RADIUS_KM,
  EARTH_RADIUS_MILES,
  EARTH_RADIUS_WGS84_METERS,
  EARTH_RADIUS_WGS84_KM,
  EARTH_RADIUS_WGS84_MILES,
  EARTH_FLATTENING_WGS84,
  METERS_PER_DEGREE_EQUATOR,
  METERS_TO_KILOMETERS,
  METERS_TO_MILES,
  SQUARE_METERS_TO_SQUARE_KILOMETERS,
  SQUARE_METERS_TO_SQUARE_MILES,
  SQUARE_METERS_TO_ACRES,
  MIN_LATITUDE,
  MAX_LATITUDE,
  MIN_LONGITUDE,
  MAX_LONGITUDE,
  DEGREES_IN_CIRCLE,
  DEGREES_TO_RADIANS,
  RADIANS_TO_DEGREES,
  TWO_PI,
  LONGITUDE_NORMALIZATION_OFFSET,
  DEFAULT_BUFFER_STEPS,
  SECONDS_PER_MINUTE,
  SECONDS_PER_DEGREE,
} from './constants';

// Distance utilities
export {
  // Haversine (most common)
  haversine,
  haversineMeters,
  haversineKm,
  haversineMiles,
  // Vincenty (most accurate)
  vincenty,
  vincentyMeters,
  vincentyKm,
  vincentyMiles,
  // Great Circle (simple and fast)
  greatCircle,
  greatCircleMeters,
  greatCircleKm,
  greatCircleMiles,
  // Rhumb Line (constant bearing)
  rhumbLine,
  rhumbLineMeters,
  rhumbLineKm,
  rhumbLineMiles,
  // Utilities
  withinDistance,
  distance,
} from './utils/distance';

// Coordinate utilities
export {
  toLatLon,
  toLonLat,
  isValidCoordinate,
  extractCoordinates,
  createPoint,
  serializeCoordinates,
  deserializeCoordinates,
  normalizeCoordinateInput,
  normalizeCoordinatesArray,
  roundGeometry,
  roundCoordinate,
  roundCoordinates, // deprecated, use roundGeometry
  roundCoord, // deprecated, use roundCoordinate
  removeDuplicateCoordinates,
  removeDuplicateCoordinatesFromGeometry,
  geojsonPolygonToLatLon,
  countPointsInGeometry,
} from './utils/coordinates';

// GeoJSON utilities
export {
  getCoordinates,
  createFeature,
  createFeatureCollection,
  extractGeometry,
  formatJSONCompact,
  getFeatureId,
  isValidPosition,
  isValidPoint,
  isValidLineString,
  isValidPolygon,
  isValidMultiPoint,
  isValidMultiLineString,
  isValidMultiPolygon,
  isValidGeometryCollection,
  isValidGeometry,
  isValidFeature,
  isValidFeatureCollection,
  validateGeoJSON,
  type ValidationResult,
  repairGeometry,
  repairFeature,
  repairFeatureCollection,
  repairGeoJSON,
  type RepairOptions,
  fixPolygonRingOrder,
  filterTinyPolygons,
  cleanGeometry,
  stripDegenerateInteriorRings,
  type StripDegenerateInteriorRingsOptions,
  stripAcuteOuterRingSpikes,
  type StripAcuteOuterRingSpikesOptions,
  enumeratePointGeoJsonFeatures,
  readPointFeatureId,
  readPointFeaturePaintColor,
  normalizePointGeoJson,
  type PointFeatureIdOptions,
  type PointFeatureStyleOptions,
  isGeoJsonValue,
  parseGeoJsonText,
} from './utils/geojson';

// Normalization utilities
export { slugify, normalize, normalizeName } from './utils/normalize';

// Color utilities
export {
  hslToHex,
  hexToHsl,
  hexToRgb,
  tryHexToRgb,
  mixHexColors,
  lightenHexTowardWhite,
  darkenHexTowardBlack,
  brightenHex,
  intensifyHex,
  createPaletteCycler,
  type Rgb,
  type Hsl,
  type PaletteCycler,
} from './utils/color';

// Easing utilities
export { easeInOutCubic, easeLinear, easeOutCubic } from './utils/easing';

// Timeline utilities
export {
  clampTimelineIndex,
  timelinePlaybackTick,
  timelineStepIndex,
  type MapTimelineSpeed,
  type MapTimelinePlaybackTick,
} from './utils/timeline';

// Replay utilities
export {
  MAP_REPLAY_ENCODING_PREFIX,
  MAP_REPLAY_PACKED_PREFIX,
  MAP_REPLAY_PATH_PREFIX,
  MAP_REPLAY_TRACK_VERSION,
  applyMapReplayFrame,
  bindMapSessionReplay,
  createMapReplay,
  createSystemMapReplayClock,
  decodeMapReplayPlayback,
  encodeMapReplayTrack,
  parseMapReplayTrack,
  readMapReplaySource,
  readMapReplayTrack,
  serializeMapReplayTrack,
  trackAlongLine,
} from './utils/replay';
export type {
  BindMapSessionReplayOptions,
  CreateMapReplayOptions,
  MapReplay,
  MapReplayClock,
  MapReplayFrame,
  MapReplayInput,
  MapReplayPlayOptions,
  MapReplayPlayback,
  MapReplaySource,
  MapReplaySourceOptions,
  MapReplayStop,
  MapReplayTrack,
  MapSessionReplayBinding,
  TrackAlongLineOptions,
} from './utils/replay';

// CSV utilities
export {
  csvEscape,
  csvCell,
  csvSerialize,
  saveTextFileInBrowser,
  type CsvRow,
} from './utils/csv';

// Camera utilities
export {
  DEFAULT_MAP_CAMERA_APPLY_DURATION_MS,
  cameraEasingInOutCubic,
  readMapCamera,
  applyMapCamera,
  isSameMapCamera,
  isMapViewDirty,
  parseMapCameraHash,
  serializeMapCameraHash,
  type MapCamera,
  type CameraMap,
  type ApplyMapCameraOptions,
} from './utils/camera';

// Viewport utilities
export {
  readViewportBounds,
  longitudeInViewport,
  pointsInViewport,
  type ViewportBounds,
} from './utils/viewport';

// Selection state
export {
  createMapSelectionState,
  applyMapSelectionChange,
  activeMapSelectionId,
  hoverEndsMapSelection,
  type MapSelectionKind,
  type MapSelectionState,
  type MapSelectionChange,
} from './utils/selection';

// Isochrone and reachability contracts
export {
  IsochroneDrawParseError,
  DEFAULT_ISOCHRONE_TIME_MINUTES,
  DEFAULT_ISOCHRONE_H3_RESOLUTION,
  parseIsochroneDrawParams,
  coordinateInIsochrone,
  type IsochroneTravelMode,
  type IsochroneRenderMode,
  type IsochroneDrawParams,
} from './utils/isochrone';

// Provider-neutral map session (MVVM view-model)
export {
  createMapSession,
  createSavedMapCamera,
  persistMapCamera,
  shouldApplySavedMapCameraRefresh,
  type SavedMapCamera,
  type SavedMapCameraRefreshOptions,
  type MapCameraPersistPort,
  type SavedMapCameraState,
  createMemoryMapPersistPort,
  createMemoryMapSelectionPort,
  createMemoryMapUrlPort,
  createHashMapUrlPort,
  type CreateMapSessionOptions,
  type MapPersistPort,
  type MapSelectionPort,
  type MapSession,
  type MapSessionIntent,
  type MapSessionPorts,
  type MapSessionState,
  type MapSessionView,
  type MapUrlPort,
} from './utils/map-session';

// Provider-neutral map runtime
export {
  MapCapabilityError,
  MapRuntime,
  createMapRuntime,
  type MapRuntimeMode,
  type MapEventSource,
  type MapCapability,
  type MapLayerDocument,
  type MapSourceDocument,
  type MapSelection,
  type MapDocument,
  type MapCommand,
  type MapEvent,
  type MapChange,
  type MapEventFilter,
  type MapEventListener,
  type MapViewAdapter,
  type MapProviderAdapter,
  type MapRuntimeOptions,
} from './utils/map-runtime';

// Bounds utilities
export {
  getBounds,
  getCenter,
  isWithinBounds,
  boundsToObject,
  type BoundsObject,
  bboxToPolygon,
  bboxToPolygonGeometry,
  calculateZoomFromBounds,
  calculateCenterAndZoom,
} from './utils/bounds';

// Bearing utilities
export {
  bearing,
  finalBearing,
  midpoint,
  destination,
  destinationMeters,
  destinationKm,
  destinationMiles,
  randomPointInCircle,
  randomPointInCircleKm,
} from './utils/bearing';

// Containment utilities
export {
  pointInPolygon,
  isPointInPolygon,
  pointInCircle,
  isPointInCircle,
  boundsContains,
  boundsContainsBounds,
  boundsIntersects,
  pointInGeometry,
  pointInGeometryCurried,
  resolvePointToFeatureProperty,
} from './utils/containment';

// Area utilities
export {
  polygonArea,
  polygonAreaKm,
  polygonAreaMiles,
  polygonAreaAcres,
  circleArea,
  circleAreaKm,
  circleAreaMiles,
  boundsArea,
  boundsAreaKm,
  boundsAreaMiles,
} from './utils/area';

// Interpolation utilities
export {
  interpolate,
  interpolateMeters,
  interpolateAlongPath,
  nearestPointOnLine,
  nearestPointOnPolyline,
  pointToLineDistance,
  pointToLineDistanceMeters,
  pointToPolylineDistanceMeters,
  type PointToLineDistanceOptions,
  type PointToLineDistanceUnits,
  headingAlongLine,
  pointAlongLine,
  pointsAlongLine,
  sliceAlongLine,
  resample,
} from './utils/interpolation';

// Conversion utilities
export type { DMS } from './utils/conversions';
export {
  toDMS,
  fromDMS,
  coordinatesToDMS,
  formatDMS,
  toRadians,
  toDegrees,
  normalizeLongitude,
  normalizeLatitude,
  normalizeCoordinates,
} from './utils/conversions';

// Simplification utilities
export {
  simplify,
  simplifyMeters,
  simplifyPolygonRing,
  simplifyPolygonRingMeters,
  simplifyPolygonRingToMaxPoints,
  simplifyGeometry,
  simplifyGeometryMeters,
} from './utils/simplify';

// Smoothing utilities (Chaikin's corner cutting)
export {
  smoothRing,
  smoothLine,
  smoothPolygon,
  smoothMultiPolygon,
  smoothGeometry,
  smoothFeatureCollection,
} from './utils/smoothing';

// Clustering utilities
export type { ClusterPoint, Cluster } from './utils/clustering';
export { gridCluster, gridClusterMeters, distanceCluster } from './utils/clustering';

// Geohash utilities
export {
  // Legacy functions (backward compatible)
  encodeGeohash,
  decodeGeohash,
  geohashBounds,
  geohashNeighbors,
  geohashNeighborsArray,
  geohashNeighbor,
  geohashesInBounds,
  validateGeohash,
  // Type-safe functions
  encodeGeohashPoint,
  encodeGeohashArea,
  decodeGeohashPoint,
  decodeGeohashArea,
  geohashPointBounds,
  geohashAreaBounds,
  geohashPointNeighbors,
  geohashAreaNeighbors,
} from './utils/geohash';


// Centroid utilities
export { polygonCentroid, pointsCentroid } from './utils/centroid';

// Length utilities
export {
  lineLength,
  lineLengthMeters,
  lineLengthKm,
  lineLengthMiles,
  perimeter,
  perimeterMeters,
  perimeterKm,
  perimeterMiles,
} from './utils/length';

// Convex hull utilities
export { convexHull } from './utils/hull';

// Union utilities
export { unionPolygons, unionAll, unionFeatures, unionWith } from './utils/union';

// Difference utilities
export { differencePolygons, differenceFeatures, subtract } from './utils/difference';

// Intersection utilities
export type { LineSegment } from './utils/intersection';
export { lineIntersection, linesIntersect } from './utils/intersection';

// Buffer utilities
export { bufferPoint } from './utils/buffer/buffer-point';
export {
  estimateTravelRadiusMeters,
  estimateTravelRadiusMiles,
} from './utils/logistics/travel-radius';
export {
  CYCLING,
  DRIVING,
  WALKING,
  isTravelerMode,
  travelerFor,
} from './utils/logistics/traveler';
export type { Traveler, TravelerMode } from './utils/logistics/traveler';
export type { RouteVehicle, RouteVehicleOptions, RouteVehiclePlace } from './utils/logistics/route-vehicle';
export { createRouteVehicle } from './utils/logistics/route-vehicle';
export type {
  RouteLeg,
  RoutePresence,
  RoutePresenceHandle,
  RouteStop,
} from './utils/logistics/route-presence';
export {
  ROUTE_STOP_SPACING_METERS,
  ROUTE_STOP_VISIT_METERS,
  createRoutePresence,
  presenceAlong,
  routePresenceFor,
  stopsAlongLine,
} from './utils/logistics/route-presence';
export { geotypeForStop, type StopGeotype } from './utils/logistics/stop-geotype';
export { ROUTE_HEX_SIZE_MAX, routeHex, routeHexSvg } from './utils/logistics/route-hex';
export type { RouteHex, RouteHexOptions } from './utils/logistics/route-hex';
export type {
  DaylightIcon,
  DaylightView,
  MapCalendar,
  MapCalendarHandle,
  MapClock,
  MapDay,
  TimeOfDayPhase,
} from './utils/calendar';
export {
  MAP_DAY_START_MINUTES,
  advanceMapCalendar,
  calendarFor,
  clockHour,
  createMapCalendar,
  createMapCalendarHandle,
  daylightIcon,
  daylightView,
  formatMapClock,
  timeOfDayPhase,
} from './utils/calendar';
export type { ReachSpec } from './utils/logistics/reach-polygon';
export { reachPolygon } from './utils/logistics/reach-polygon';

// Spatial index interoperability utilities (type guards + constructors only; see ./spatial/decode for H3 decode)
export {
  isGeohash,
  isH3,
  isGeohashPoint,
  isGeohashArea,
  isH3Point,
  isH3Area,
  getSpatialIndexType,
  asGeohashPoint,
  asGeohashArea,
  asH3Point,
  asH3Area,
} from './utils/spatial';

export {
  asCountryCode,
  asCountyFips,
  asCountyFipsOrUndefined,
  asDMA,
  asDMAOrUndefined,
  asDmaSlug,
  asDmaSlugOrUndefined,
  asMacroRegion,
  asMacroRegionOrUndefined,
  asPlaceKey,
  asPlaceKeyOrUndefined,
  asStateCode,
  asStateCodeOrUndefined,
  asZipCode,
  asZipCodeOrUndefined,
  canonicalDmaSlug,
  normalizeCountyFipsDigits,
  normalizeKebabSlug,
  normalizePlaceKey,
  normalizeStateCode,
  normalizeZipDigits,
  parseGeoRef,
  placeKeyFromStateAndSlug,
  WSCountry,
  WSCounty,
  WSDMA,
  WSDMARecord,
  WSGeohash,
  WSH3,
  WSPlace,
  WSPlaceInState,
  WSPoint,
  WSTract,
  WSZip,
} from './utils/geo-identity';


// TopoJSON conversion utilities
export type {
  Topology,
  GeometryObject as TopoGeometryObject,
  Properties as TopoProperties,
} from './utils/topojson';
export {
  geojsonToTopology,
  simplifyFeatureCollectionTopology,
  simplifyTopologyMeters,
  topoFeature,
  topoGeometriesByProperty,
  topoMerge,
  topoMesh,
  topoNeighbors,
  topoObjectNames,
} from './utils/topojson';

// Cache utilities
export type { CacheOptions, CacheStats } from './utils/cache';
export { GeoCache, roundForCacheKey, coordinateCacheKey } from './utils/cache';

// API tracking utilities
export { ApiTracker, BudgetExceededError } from './utils/api-tracker';

// Retry utilities
export type { RetryOptions } from './utils/retry';
export { withRetry, delay } from './utils/retry';

// Logger utilities
export type { LoggerOptions, DebugLogger, Logger } from './utils/logger';
export {
  createLogger,
  createWaystoneLogger,
  waystoneNotify,
  waystoneTag,
  formatWaystoneMessage,
  getWaystoneLogTheme,
  setWaystoneLogTheme,
} from './utils/logger';
export {
  WAYSTONE_LOG_THEME,
  WAYSTONE_LOG_THEME_LIGHT,
  logThemeForMapTheme,
} from './utils/waystone-log-theme';
export { waystoneDebug } from './utils/waystone-debug';
