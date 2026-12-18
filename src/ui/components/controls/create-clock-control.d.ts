export type ClockMap = {
    getContainer?: () => HTMLElement;
};
export type ClockControl = {
    onAdd: (map: ClockMap) => HTMLElement;
    onRemove: () => void;
};
export declare function createClockControl(options: {
    owner: () => object;
}): ClockControl;
