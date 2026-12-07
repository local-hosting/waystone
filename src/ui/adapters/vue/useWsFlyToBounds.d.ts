import { type Ref } from 'vue';
import { type WsFlyToBoundsDetail } from '../shared/fly-to-bounds-events';
export declare function useWsFlyToBounds(sourceId: Ref<string>, onFly: (detail: WsFlyToBoundsDetail) => void): void;
export { dispatchWsFlyToBounds } from '../shared/fly-to-bounds-events';
