import { type StyleOverlaySpec } from '../../components/elements/map/style/preserve-custom-style-overlays';
type MapWithSetStyle = {
    getStyle?: () => StyleOverlaySpec | null | undefined;
    setStyle: (style: unknown, options?: unknown) => void;
    __wsPreserveOverlays?: boolean;
};
/** Wrap `map.setStyle` once so object theme swaps keep app-owned overlays mounted. */
export declare function patchMapLibreSetStyleToPreserveOverlays(map: MapWithSetStyle | null | undefined): void;
export {};
