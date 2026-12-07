export type LabeledAction = {
    id: string;
    label: string;
    /** Built-in slug — renders icon chrome like terrain (`ws-ctrl-action-icon--{slug}`). */
    icon?: string;
};
export type LabeledActionsControlOptions = {
    getActions: () => LabeledAction[];
    onAction?: (id: string) => void;
    /** Accessible name for the control group. */
    groupLabel?: string;
};
export type LabeledActionsControl = {
    onAdd: (_map: unknown) => HTMLElement;
    onRemove: () => void;
    rebuild: () => void;
};
/** Parse JSON `actions` attribute value for `ws-control-actions`. */
export declare function parseLabeledActionsAttribute(value: string | null): LabeledAction[];
/**
 * Fallback IControl (Mapbox / MapLibre) — labeled buttons in a ctrl-group.
 */
export declare function createLabeledActionsControl(options: LabeledActionsControlOptions): LabeledActionsControl;
