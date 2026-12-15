/**
 * Whether the User came to the privacy note through one of the app's own links. Then Back can
 * return along the history to where they were; on a typed or shared address it goes to Hjem.
 */
let fromApp = false;

export function markArrivedFromApp(): void {
  fromApp = true;
}

export function arrivedFromApp(): boolean {
  return fromApp;
}
