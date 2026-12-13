import { onUnmounted, shallowRef, type ShallowRef } from 'vue';
import type {
  MapSession,
  MapSessionIntent,
  MapSessionState,
} from '@local-hosting/waystone/core/map-session';

export type UseWsMapSessionReturn = {
  state: ShallowRef<MapSessionState>;
  dispatch: (intent: MapSessionIntent) => Promise<MapSessionState>;
  session: MapSession;
};

/** Subscribe a Vue host to a framework-neutral map session. */
export function useWsMapSession(session: MapSession): UseWsMapSessionReturn {
  const state = shallowRef(session.getState());
  const stop = session.subscribe((next) => {
    state.value = next;
  });
  onUnmounted(stop);
  return {
    state,
    dispatch: (intent) => session.dispatch(intent),
    session,
  };
}
