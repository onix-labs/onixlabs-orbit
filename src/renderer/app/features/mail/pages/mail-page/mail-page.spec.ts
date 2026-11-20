import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { MailStore } from '../../services/mail-store';
import { MailPage } from './mail-page';

describe('MailPage', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<MailPage>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: OrbitBridge, useValue: bridge }, MailStore],
    });
    fixture = TestBed.createComponent(MailPage);
    await fixture.whenStable();
    await TestBed.inject(MailStore).start();
    await fixture.whenStable();
  });

  it('shows the folders, the unified inbox and an empty reading pane', (): void => {
    const text: string = hostElement(fixture).textContent;
    expect(text).toContain('All inboxes');
    expect(text).toContain('No message open');
    expect(hostElement(fixture).querySelectorAll('[data-testid="message-row"]').length).toBeGreaterThan(5);
  });

  it('opens a message with J, and moves on with J', async (): Promise<void> => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'j' }));
    await fixture.whenStable();
    const first: string | undefined = queryByTestId(fixture, 'reading-subject')?.textContent;
    expect(first).toBeTruthy();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'j' }));
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'reading-subject')?.textContent).not.toBe(first);
  });

  it('shows an empty state when there are no accounts', async (): Promise<void> => {
    await bridge.accounts.remove({ accountId: pretendAccount.id });
    await fixture.whenStable();
    expect(hostElement(fixture).textContent).toContain('No mail accounts');
  });
});
