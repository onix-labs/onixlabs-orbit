import type { MailNotificationSettings } from './mail-notification-settings';

/**
 * Notifications as they are until the user changes them: on, for inboxes, with a preview and a sound.
 */
export const mailNotificationDefaults: MailNotificationSettings = {
  isEnabled: true,
  isInboxOnly: true,
  isPreviewShown: true,
  isSilent: false,
  isDockCountShown: true,
  mutedAccountIds: [],
};
