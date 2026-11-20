/**
 * What a site may ask for. Ported from Neo.
 */
export enum SitePermission {
  Camera = 'camera',
  Microphone = 'microphone',
  Location = 'location',
  Notifications = 'notifications',
  ClipboardRead = 'clipboard-read',
  Midi = 'midi',
  WindowManagement = 'window-management',
  IdleDetection = 'idle-detection',
  OpenExternal = 'open-external',
}
