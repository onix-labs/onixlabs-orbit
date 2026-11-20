import { Intent } from './intent';

/**
 * The icon that goes with an intent in notices and toasts.
 * @param intent The intent.
 * @returns Returns the icon's name.
 */
export function intentIcon(intent: Intent): string {
  switch (intent) {
    case Intent.Success:
      return 'circle-check';
    case Intent.Warning:
      return 'alert-triangle';
    case Intent.Danger:
      return 'alert-circle';
    case Intent.Info:
      return 'info-circle';
    case Intent.Primary:
    case Intent.Neutral:
    case Intent.Notification:
      return 'bell';
  }
}
