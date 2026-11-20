import { SitePermission } from '@shared/browser/site-permission';
import { describe, expect, it } from 'vitest';

import { classifyPermission } from './classify-permission';
import { PermissionHandlingKind } from './permission-handling-kind';

describe('classifyPermission', (): void => {
  it('asks for the devices a media request names', (): void => {
    expect(classifyPermission('media', ['video'])).toEqual({
      kind: PermissionHandlingKind.Ask,
      permissions: [SitePermission.Camera],
    });
    expect(classifyPermission('media', ['audio']).permissions).toEqual([SitePermission.Microphone]);
    expect(classifyPermission('media', []).permissions).toEqual([SitePermission.Camera, SitePermission.Microphone]);
  });

  it('asks before a normal site shows notifications', (): void => {
    expect(classifyPermission('notifications').kind).toBe(PermissionHandlingKind.Ask);
  });

  it('allows what follows from something the user did', (): void => {
    expect(classifyPermission('fullscreen').kind).toBe(PermissionHandlingKind.Allow);
    expect(classifyPermission('clipboard-sanitized-write').kind).toBe(PermissionHandlingKind.Allow);
  });

  it('refuses hardware and anything unknown', (): void => {
    expect(classifyPermission('usb').kind).toBe(PermissionHandlingKind.Deny);
    expect(classifyPermission('something-new').kind).toBe(PermissionHandlingKind.Deny);
  });
});
