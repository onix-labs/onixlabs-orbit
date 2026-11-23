import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { pretendAccount } from '@shared/accounts/pretend-account';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import { PretendMailbox } from '@shared/mail/pretend/pretend-mailbox';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { MailboxKind } from '../../services/mailbox-kind';
import { draggedMailType } from '../message-list/dragged-mail-type';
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

  it('shows folders inside folders, and folds them away', async (): Promise<void> => {
    localStorage.removeItem('orbit.mail.foldedFolders');
    const mailbox: PretendMailbox = new PretendMailbox(pretendAccount, new Date());
    const projects: MailFolderId | undefined = mailbox.createFolder('Projects', undefined);
    const orbit: MailFolderId | undefined = mailbox.createFolder('Orbit', projects);
    mailbox.createFolder('Releases', orbit);
    fixture.componentRef.setInput('folders', mailbox.folders());
    await fixture.whenStable();
    const shown: () => ReadonlyArray<string | null> = (): ReadonlyArray<string | null> =>
      [...hostElement(fixture).querySelectorAll('[data-folder]')].map((item: Element): string | null =>
        item.getAttribute('data-folder'),
      );
    expect(shown()).toContain('Projects / Orbit / Releases');

    hostElement(fixture).querySelector<HTMLElement>('[data-folder="Projects"] [data-testid="folder-fold"]')?.click();
    await fixture.whenStable();
    expect(shown()).toContain('Projects');
    expect(shown()).not.toContain('Projects / Orbit');
    expect(localStorage.getItem('orbit.mail.foldedFolders')).toContain(String(projects));
  });

  it('takes dropped message rows onto a folder, and nothing else', (): void => {
    const dropped: Array<MailFolder> = [];
    fixture.componentInstance.dropOnFolder.subscribe((folder: MailFolder): void => {
      dropped.push(folder);
    });
    const archive: HTMLElement | undefined = queryByTestId(fixture, 'folder-archive');

    const file: Event = dragEvent('drop', ['Files']);
    archive?.dispatchEvent(file);
    expect(file.defaultPrevented).toBe(false);
    expect(dropped).toHaveLength(0);

    const rows: Event = dragEvent('drop', [draggedMailType]);
    archive?.dispatchEvent(rows);
    expect(rows.defaultPrevented).toBe(true);
    expect(dropped[0]?.name).toBe('Archive');
  });

  it('refuses rows dropped on Drafts', (): void => {
    const dropped: Array<MailFolder> = [];
    fixture.componentInstance.dropOnFolder.subscribe((folder: MailFolder): void => {
      dropped.push(folder);
    });
    queryByTestId(fixture, 'folder-drafts')?.dispatchEvent(dragEvent('drop', [draggedMailType]));
    expect(dropped).toHaveLength(0);
  });
});

// jsdom has no DragEvent, so an event carries a stand-in for its data.
function dragEvent(type: string, types: ReadonlyArray<string>): Event {
  const event: Event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', { value: { types, dropEffect: 'none' } });
  return event;
}
