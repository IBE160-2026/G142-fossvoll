// One-shot notices that survive a client-side route change only (never stored, so a reload
// shows the normal Hjem and never replays a finish). Read with `peek`, cleared explicitly:
// never consumed during render.

/** Set by the Gym Room after a zero-Set finish: Hjem shows Buddy's kind line once. */
let zeroSetNotice = false;
/** Set by Hjem's stale dialog: the Gym Room finishes this Session as soon as it has loaded. */
let finishOnArrival: string | null = null;

export const setZeroSetNotice = () => {
  zeroSetNotice = true;
};
export const peekZeroSetNotice = () => zeroSetNotice;
export const clearZeroSetNotice = () => {
  zeroSetNotice = false;
};

export const requestFinishOnArrival = (sessionId: string) => {
  finishOnArrival = sessionId;
};
export const peekFinishOnArrival = () => finishOnArrival;
export const clearFinishOnArrival = () => {
  finishOnArrival = null;
};
