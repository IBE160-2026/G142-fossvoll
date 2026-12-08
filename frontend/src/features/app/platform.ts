const IOS_DEVICE = /\b(iPhone|iPad|iPod)\b/;
// Other browsers and in-app web views on iOS also say "Safari" in their user agent.
const NOT_SAFARI = /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|YaBrowser|GSA\/|FBAN|FBAV|Instagram|Line\//;

/** iPhone/iPad Safari (iPadOS desktop mode says "Macintosh" but has touch). */
export function isIosSafari(userAgent: string, maxTouchPoints = 0): boolean {
  const ios = IOS_DEVICE.test(userAgent) || (/\bMacintosh\b/.test(userAgent) && maxTouchPoints > 1);
  return ios && /Version\/[\d.]+.*Safari\//.test(userAgent) && !NOT_SAFARI.test(userAgent);
}

/** Running from the Home Screen (iOS) or as an installed app. */
export function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
}

/** Whether to invite this visitor to add the app to the Home Screen. Client only. */
export function shouldInviteToHomeScreen(): boolean {
  return isIosSafari(navigator.userAgent, navigator.maxTouchPoints) && !isStandalone();
}
