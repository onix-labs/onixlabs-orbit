import { describe, expect, it } from 'vitest';

import { isWrappedNotificationCheck } from './is-wrapped-notification-check';
import type { PermissionCheckSource } from './permission-check-source';

const page: PermissionCheckSource = {
  isMainFrame: true,
  requestingUrl: 'https://chat.example/',
  isWindowOfItsOwn: false,
};

describe('isWrappedNotificationCheck', (): void => {
  it('is true for the docked app’s own page', (): void => {
    expect(isWrappedNotificationCheck('notifications', page)).toBe(true);
  });

  it('is false where the browser’s own notifications would show', (): void => {
    expect(isWrappedNotificationCheck('notifications', { ...page, isMainFrame: false })).toBe(false);
    expect(isWrappedNotificationCheck('notifications', { ...page, requestingUrl: undefined })).toBe(false);
    expect(isWrappedNotificationCheck('notifications', { ...page, isWindowOfItsOwn: true })).toBe(false);
  });

  it('is false for any other permission', (): void => {
    expect(isWrappedNotificationCheck('geolocation', page)).toBe(false);
  });
});
