import { SitePermission } from '@shared/browser/site-permission';

import type { PermissionHandling } from './permission-handling';
import { PermissionHandlingKind } from './permission-handling-kind';

const allow: PermissionHandling = { kind: PermissionHandlingKind.Allow, permissions: [] };
const deny: PermissionHandling = { kind: PermissionHandlingKind.Deny, permissions: [] };

function ask(...permissions: ReadonlyArray<SitePermission>): PermissionHandling {
  return { kind: PermissionHandlingKind.Ask, permissions };
}

/**
 * Sorts a Chromium permission (as Electron names it) into what Orbit does with it. Ported from Neo.
 * Media requests name the devices they want; a request for neither is treated as asking for both,
 * as Chrome does.
 * @param permission Electron's name for the permission.
 * @param mediaTypes The devices a media request wants.
 * @returns Returns how to handle it.
 */
export function classifyPermission(permission: string, mediaTypes: ReadonlyArray<string> = []): PermissionHandling {
  switch (permission) {
    case 'media': {
      const wantsVideo: boolean = mediaTypes.includes('video');
      const wantsAudio: boolean = mediaTypes.includes('audio');
      if (wantsVideo && !wantsAudio) {
        return ask(SitePermission.Camera);
      }
      if (wantsAudio && !wantsVideo) {
        return ask(SitePermission.Microphone);
      }
      return ask(SitePermission.Camera, SitePermission.Microphone);
    }
    case 'geolocation':
      return ask(SitePermission.Location);
    case 'notifications':
      return ask(SitePermission.Notifications);
    case 'clipboard-read':
      return ask(SitePermission.ClipboardRead);
    case 'midi':
    case 'midiSysex':
      return ask(SitePermission.Midi);
    case 'window-management':
      return ask(SitePermission.WindowManagement);
    case 'idle-detection':
      return ask(SitePermission.IdleDetection);
    // These follow from something the user did on the page, as in other browsers.
    case 'fullscreen':
    case 'pointerLock':
    case 'keyboardLock':
    case 'clipboard-sanitized-write':
    case 'speaker-selection':
    case 'storage-access':
    case 'top-level-storage-access':
      return allow;
    // Links to other apps never reach Chromium's own handling: the page view stops each one and
    // Orbit's app-link gate asks about it (`AppLinkGate`), so anything that still gets here is
    // refused.
    case 'openExternal':
    default:
      return deny;
  }
}
