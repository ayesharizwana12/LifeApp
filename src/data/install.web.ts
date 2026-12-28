/**
 * An iPhone keeps a Home Screen app's storage apart from Safari's, and Safari clears a site it has not seen for 7 days.
 * So on an iPhone people are asked to add the app first and enter their code there.
 */
export function needsInstall() {
  const { userAgent, maxTouchPoints } = navigator;
  const apple = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  return apple && !matchMedia('(display-mode: standalone)').matches && !(navigator as { standalone?: boolean }).standalone;
}
export const siteAddress = () => location.origin + (process.env.EXPO_BASE_URL ?? '') + '/';
export const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
// Asks the browser not to clear this app's storage when the phone runs low.
void navigator.storage?.persist?.().catch(() => false);
