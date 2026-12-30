import type { PermissionCheckSource } from './permission-check-source';

/**
 * Checks whether a docked app's page is asking about the notifications Orbit's preload replaced.
 * The replacement says they are granted, so the permission must say so too: a page told both
 * "granted" and "denied" looks like a machine to a site's bot check. Only the app's own top document
 * has the replacement. A service worker (no address), a frame and a sign-in window have the
 * browser's own notifications, which would get past the dock's mute, so they stay refused.
 * @param permission The permission asked about.
 * @param source What is asking.
 * @returns Returns `true` when the page should hear that it is granted.
 */
export function isWrappedNotificationCheck(permission: string, source: PermissionCheckSource): boolean {
  return (
    permission === 'notifications' &&
    source.isMainFrame &&
    source.requestingUrl !== undefined &&
    !source.isWindowOfItsOwn
  );
}
