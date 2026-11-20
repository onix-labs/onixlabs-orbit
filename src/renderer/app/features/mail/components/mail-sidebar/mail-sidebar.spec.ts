import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { pretendAccount } from '@shared/accounts/pretend-account';
import type { MailFolder } from '@shared/mail/mail-folder';
import { PretendMailbox } from '@shared/mail/pretend/pretend-mailbox';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { MailboxKind } from '../../services/mailbox-kind';
import { MailSidebar } from './mail-sidebar';

describe('MailSidebar', (): void => {
  let fixture: ComponentFixture<MailSidebar>;
  const folders: ReadonlyArray<MailFolder> = new PretendMailbox(pretendAccount, new Date()).folders();

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(MailSidebar);
    fixture.componentRef.setInput('accounts', [{ ...pretendAccount, needsSignIn: false }]);
    fixture.componentRef.setInput('folders', folders);
    fixture.componentRef.setInput('selection', { kind: MailboxKind.Unified, folder: undefined });
    await fixture.whenStable();
  });

  it('shows each folder with its unread count, and the inboxes together', (): void => {
    const text: string = hostElement(fixture).textContent;
    expect(text).toContain('All inboxes');
    expect(text).toContain('Receipts');
    const inbox: MailFolder | undefined = folders[0];
    expect(queryByTestId(fixture, 'mailbox-unified')?.textContent).toContain(String(inbox?.unreadCount));
  });

  it('asks to open a folder', (): void => {
    const chosen: Array<MailFolder> = [];
    fixture.componentInstance.selectFolder.subscribe((folder: MailFolder): void => {
      chosen.push(folder);
    });
    queryByTestId(fixture, 'folder-sent')?.querySelector('button')?.click();
    expect(chosen[0]?.name).toBe('Sent');
  });
});
