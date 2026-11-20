/**
 * What a piece of feedback means, which decides its colour.
 */
export enum Intent {
  Neutral = 'neutral',
  Primary = 'primary',
  Success = 'success',
  Warning = 'warning',
  Danger = 'danger',
  Info = 'info',
  /** Unread counts: a red that is the same in both themes. */
  Notification = 'notification',
}
