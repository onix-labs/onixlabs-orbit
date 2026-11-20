import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { PermissionDecision } from '@shared/browser/permission-decision';
import { SitePermission } from '@shared/browser/site-permission';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { hostElement } from '../../../../../../testing/host-element';
import { SitePermissionsState } from '../../services/site-permissions-state';
import { PermissionsPage } from './permissions-page';

describe('PermissionsPage', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<PermissionsPage>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    await bridge.browser.setSitePermission({
      origin: 'https://meet.example',
      permission: SitePermission.Camera,
      decision: PermissionDecision.Allow,
    });
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }, SitePermissionsState] });
    fixture = TestBed.createComponent(PermissionsPage);
    await fixture.whenStable();
    await fixture.whenStable();
  });

  it('lists each site’s answers', (): void => {
    expect(hostElement(fixture).textContent).toContain('https://meet.example');
    expect(hostElement(fixture).textContent).toContain('Use your camera');
  });

  it('forgets an answer', async (): Promise<void> => {
    hostElement(fixture).querySelector<HTMLButtonElement>('.row button')?.click();
    await fixture.whenStable();
    expect(await bridge.browser.listSitePermissions()).toEqual([]);
  });
});
