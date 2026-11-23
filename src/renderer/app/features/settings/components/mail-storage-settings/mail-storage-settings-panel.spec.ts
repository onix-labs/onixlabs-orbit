import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { hostElement } from '../../../../../../testing/host-element';
import { MailStorageSettingsPanel } from './mail-storage-settings-panel';

describe('MailStorageSettingsPanel', (): void => {
  let fixture: ComponentFixture<MailStorageSettingsPanel>;
  let bridge: PreviewOrbitBridge;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(MailStorageSettingsPanel);
    await fixture.whenStable();
  });

  it('shows the space downloaded mail takes, and keeps a new limit', async (): Promise<void> => {
    await vi.waitFor(async (): Promise<void> => {
      await fixture.whenStable();
      expect(hostElement(fixture).querySelector('[data-testid="mail-storage-used"]')?.textContent).toContain('4.0 MB');
    });
    const select: HTMLSelectElement | null = hostElement(fixture).querySelector('select');
    if (select === null) {
      throw new Error('No limit.');
    }
    select.value = '5120';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    await vi.waitFor(async (): Promise<void> => {
      expect((await bridge.mail.getStorage()).limitMegabytes).toBe(5120);
    });
  });
});
