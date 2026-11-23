import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { pretendAccount } from '@shared/accounts/pretend-account';
import type { MailFolder } from '@shared/mail/mail-folder';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import { mailFolderIdSchema } from '@shared/mail/mail-folder-id-schema';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import type { FolderChoice } from './folder-choice';
import { MovePicker } from './move-picker';

function folder(id: string, name: string): MailFolder {
  return {
    accountId: pretendAccount.id,
    id: mailFolderIdSchema.parse(id),
    name,
    role: MailFolderRole.Other,
    unreadCount: 0,
    totalCount: 0,
  };
}

function choiceOf(folder: MailFolder): FolderChoice {
  return { folder, path: folder.name };
}

describe('MovePicker', (): void => {
  let fixture: ComponentFixture<MovePicker>;
  const close: ReturnType<typeof vi.fn> = vi.fn();

  beforeEach(async (): Promise<void> => {
    close.mockReset();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: DIALOG_DATA,
          useValue: {
            heading: 'Move to',
            choices: [choiceOf(folder('a', 'Receipts')), choiceOf(folder('b', 'Projects / Orbit'))],
          },
        },
        { provide: DialogRef, useValue: { close } },
      ],
    });
    fixture = TestBed.createComponent(MovePicker);
    await fixture.whenStable();
  });

  it('narrows the folders as the user types, and Enter takes the first', async (): Promise<void> => {
    const element: HTMLElement = hostElement(fixture);
    const field: HTMLInputElement | null = element.querySelector('input');
    if (field === null) {
      throw new Error('No search box.');
    }
    field.value = 'orb';
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(element.querySelectorAll('[data-testid="move-picker-folder"]')).toHaveLength(1);
    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    expect(close).toHaveBeenCalledWith(expect.objectContaining({ path: 'Projects / Orbit' }));
  });

  it('shows a folder name as text, never as markup', async (): Promise<void> => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: DIALOG_DATA,
          useValue: { heading: 'Move to', choices: [choiceOf(folder('x', '<img src=x onerror=alert(1)>'))] },
        },
        { provide: DialogRef, useValue: { close } },
      ],
    });
    const other: ComponentFixture<MovePicker> = TestBed.createComponent(MovePicker);
    await other.whenStable();

    expect(hostElement(other).querySelector('img')).toBeNull();
    expect(hostElement(other).textContent).toContain('<img src=x onerror=alert(1)>');
  });
});
