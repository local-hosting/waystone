/**
 * Labeled Actions Control
 *
 * Text buttons in MapLibre ctrl-group chrome for host-specific actions.
 *
 * Usage:
 * <ws-control-actions
 *   position="bottom-right"
 *   actions='[{"id":"save","label":"Save view"}]'
 * ></ws-control-actions>
 *
 * Dispatches bubbling `action` with `detail: { id: string }`.
 */
import { BaseControl } from '../base-control';
import { createLabeledActionsControl } from './create-labeled-actions-control';
export declare class ActionsControlElement extends BaseControl {
    static observedAttributes: string[];
    protected getDefaultPosition(): string;
    protected createControl(): Promise<ReturnType<typeof createLabeledActionsControl>>;
    protected handleAttributeChange(name: string, oldValue: string | null, newValue: string | null): void;
}
