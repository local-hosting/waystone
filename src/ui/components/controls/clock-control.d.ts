/**
 * Day and clock for the map that owns this control.
 *
 * <ws-control-clock position="top-left"></ws-control-clock>
 */
import { BaseControl } from '../base-control';
import { createClockControl } from './create-clock-control';
export declare class ClockControlElement extends BaseControl {
    static observedAttributes: string[];
    protected getDefaultPosition(): string;
    protected createControl(): Promise<ReturnType<typeof createClockControl>>;
}
