// One-shot notices that survive a client-side route change only (never stored, so a reload
// shows the normal Hjem and never replays a finish). Read with `peek`, cleared explicitly:
// never consumed during render.

/** Set by the Gym Room after a zero-Set finish: Hjem shows Buddy's kind line once. */
let zeroSetNotice = false;
/** Set by the Gym Room after a finish with Sets: the id of that Session, so Hjem can check for a milestone. */
let milestoneCheck: string | null = null;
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

export const setMilestoneCheck = (sessionId: string) => {
  milestoneCheck = sessionId;
};
export const peekMilestoneCheck = () => milestoneCheck;
export const clearMilestoneCheck = () => {
  milestoneCheck = null;
};

/** The id of the Mood greeting shown last, so Buddy never repeats it twice in a row (in memory only). */
let lastGreetingId: string | undefined;
export const peekLastGreeting = () => lastGreetingId;
export const setLastGreeting = (id: string) => {
  lastGreetingId = id;
};
