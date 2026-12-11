import { useEffect, useState } from 'react';
import type {
  MapSession,
  MapSessionIntent,
  MapSessionState,
} from '@local-hosting/waystone/core/map-session';

export type UseWsMapSessionReturn = {
  state: MapSessionState;
  dispatch: (intent: MapSessionIntent) => Promise<MapSessionState>;
  session: MapSession;
};

/** Subscribe a React host to a framework-neutral map session. */
export function useWsMapSession(session: MapSession): UseWsMapSessionReturn {
  const [state, setState] = useState(session.getState());
  useEffect(() => session.subscribe(setState), [session]);
  return {
    state,
    dispatch: (intent) => session.dispatch(intent),
    session,
  };
}
