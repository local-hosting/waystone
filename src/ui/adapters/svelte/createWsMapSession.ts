import type {
  MapSession,
  MapSessionIntent,
  MapSessionState,
} from '@local-hosting/waystone/core/map-session';
import { createStore } from './subscribe';

export type CreateWsMapSessionReturn = {
  state: ReturnType<typeof createStore<MapSessionState>>;
  dispatch: (intent: MapSessionIntent) => Promise<MapSessionState>;
  session: MapSession;
  dispose: () => void;
};

/** Subscribe a Svelte host to a framework-neutral map session. */
export function createWsMapSession(session: MapSession): CreateWsMapSessionReturn {
  const state = createStore(session.getState());
  const stop = session.subscribe((next) => {
    state.set(next);
  });
  return {
    state,
    dispatch: (intent) => session.dispatch(intent),
    session,
    dispose() {
      stop();
      state.clearSubscribers();
    },
  };
}
