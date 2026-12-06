/**
 * True when `host` sits under a registered `ws-map-collection` custom element.
 * An unupgraded `<ws-map-collection>` tag must not defer map init (maps would stay blank).
 */
export function isUpgradedMapCollectionAncestor(
  host: Element,
  getCollectionCtor: () => CustomElementConstructor | undefined = () =>
    customElements.get('ws-map-collection'),
): boolean {
  const parent = host.closest('ws-map-collection');
  if (!parent) return false;
  const CollectionCtor = getCollectionCtor();
  return Boolean(CollectionCtor && parent instanceof CollectionCtor);
}
