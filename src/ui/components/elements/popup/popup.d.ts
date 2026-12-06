/**
 * Waystone Popup Component
 *
 * Creates styled popups for displaying information on maps.
 * Works with both MapTiler (MapLibre GL JS) and Mapbox GL JS providers.
 *
 * Usage:
 * <ws-popup lat="40.7128" lng="-74.0060" content="Hello World"></ws-popup>
 *
 * Or use static methods for programmatic popup creation:
 * PopupElement.createPopup({ anchor: 'bottom' })
 * PopupElement.showPointPopup(popup, map, lngLat, title, properties)
 */
import { MapChildElement } from '../../map-child-element';
import type { StyledPopupOptions, PointPopupProperties, PopupContentOptions } from '@local-hosting/waystone/core/types';
import { fadeOutPopup as fadeOutPopupApi } from './popup-api';
export type { PopupOptions, StyledPopupOptions, PointPopupProperties, PopupTag, PopupAction, PopupContentOptions, } from '@local-hosting/waystone/core/types';
export declare class PopupElement extends MapChildElement {
    static observedAttributes: string[];
    private popupInstance;
    constructor();
    protected onMapReady(): Promise<void>;
    protected onStyleLoad(): void;
    private showPopup;
    private removePopup;
    attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void;
    disconnectedCallback(): void;
    open(): void;
    close(): void;
    setContent(content: string): void;
    setPosition(lat: number, lng: number): void;
    static injectPopupStyles(): boolean;
    static createPopupWithProvider(provider: any, options?: StyledPopupOptions): any;
    static createPopup(options?: StyledPopupOptions): any;
    static createStyledPopup(options?: StyledPopupOptions): any;
    static buildPopupContent(title?: string, properties?: PointPopupProperties): HTMLElement;
    static buildPopupContentGeneric(options: PopupContentOptions): HTMLElement;
    static showPopupGeneric(map: any, lngLat: {
        lng: number;
        lat: number;
    }, options: PopupContentOptions, closeButton?: boolean): any;
    static addTagsToPopup(popup: any, tags: Array<{
        label?: string;
        value: string;
    } | string>): void;
    static closeAllPopups(map: any): void;
    static determineAnchor(map: any, lngLat: {
        lng: number;
        lat: number;
    }): 'top' | 'bottom';
    static stylePopupElement(popupElement: HTMLElement, anchor: 'top' | 'bottom'): void;
    static showPointPopup(popup: any, map: any, lngLat: {
        lng: number;
        lat: number;
    }, title?: string, properties?: PointPopupProperties, provider?: any, closeButton?: boolean): any;
    static fadeOutPopup(popup: any, onComplete?: () => void, reason?: Parameters<typeof fadeOutPopupApi>[2]): void;
    static closePopup(popup: any): Promise<void>;
}
export declare function dispatchClearPopupsEvent(sourceId?: string): void;
export declare function onClearPopupsEvent(sourceId: string, onClear: () => void): () => void;
