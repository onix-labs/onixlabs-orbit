import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { pretendAccount } from '@shared/accounts/pretend-account';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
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

  async function openSubject(subject: string): Promise<string> {
    const found: MailMessageSummary | undefined = (await bridge.mail.listMessages({ limit: 100 })).find(
      (candidate: MailMessageSummary): boolean => candidate.subject.includes(subject),
    );
    if (found === undefined) {
      throw new Error(`No message about ${subject}.`);
    }
    await TestBed.inject(MailStore).open(found);
    await fixture.whenStable();
    return found.id;
  }

  it('hands an invitation to the calendar, saying that answering sends a reply', async (): Promise<void> => {
    const id: string = await openSubject('Design sync');
    expect(queryByTestId(fixture, 'invitation')?.textContent).toContain('send your reply to the organiser');
    queryByTestId(fixture, 'add-to-calendar')?.click();
    queryByTestId(fixture, 'accept-invitation')?.click();
    await fixture.whenStable();
    expect(bridge.mail.handedOff).toEqual([`invitation:${id}`, `accepted:${id}`]);
  });

  it('makes a to-do and a note from the open message', async (): Promise<void> => {
    const id: string = await openSubject('Dinner');
    queryByTestId(fixture, 'create-todo')?.click();
    queryByTestId(fixture, 'save-to-notes')?.click();
    await fixture.whenStable();
    expect(bridge.mail.handedOff).toEqual([`todo:${id}`, `note:${id}`]);
    expect(queryByTestId(fixture, 'invitation')).toBeUndefined();
  });

  it('starts a new message when brought here by File › New Message', async (): Promise<void> => {
    await TestBed.inject(Router).navigate([], { queryParams: { compose: 'new' } });
    await fixture.whenStable();
    expect(document.querySelector('app-compose-dialog')).not.toBeNull();
    expect(TestBed.inject(Router).url).not.toContain('compose');
  });
});
