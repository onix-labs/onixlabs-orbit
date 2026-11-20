import { SitePermission } from './site-permission';

/**
 * Names a permission the way a prompt or the site permissions page shows it.
 * @param permission The permission.
 * @returns Returns its name, in sentence case.
 */
export function describeSitePermission(permission: SitePermission): string {
  switch (permission) {
    case SitePermission.Camera:
      return 'Use your camera';
    case SitePermission.Microphone:
      return 'Use your microphone';
    case SitePermission.Location:
      return 'Know your location';
    case SitePermission.Notifications:
      return 'Show notifications';
    case SitePermission.ClipboardRead:
      return 'See what you copy';
    case SitePermission.Midi:
      return 'Use your MIDI devices';
    case SitePermission.WindowManagement:
      return 'Manage windows on your screens';
    case SitePermission.IdleDetection:
      return 'Know when you are away';
    case SitePermission.OpenExternal:
      return 'Open other apps';
  }
}
