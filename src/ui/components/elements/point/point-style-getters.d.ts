import { PointBase } from './point-base';
/** Paint/style accessors shared by visual and crosswalk-backed ws-point. */
export declare class PointStyleGetters extends PointBase {
    get color(): string;
    get size(): number;
    get opacity(): number;
    get pointBlur(): number;
    get strokeColor(): string;
    get strokeWidth(): number;
    get strokeOpacity(): number;
    get shadow(): boolean;
    get shadowColor(): string;
    get shadowBlur(): number;
    get shadowOpacity(): number;
    get glow(): boolean;
    get glowColor(): string;
    get glowOpacity(): number;
    get glowBlur(): number;
}
