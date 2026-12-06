/**
 * True when `host` sits under a registered `ws-map-collection` custom element.
 * An unupgraded `<ws-map-collection>` tag must not defer map init (maps would stay blank).
 */
export declare function isUpgradedMapCollectionAncestor(host: Element, getCollectionCtor?: () => CustomElementConstructor | undefined): boolean;
