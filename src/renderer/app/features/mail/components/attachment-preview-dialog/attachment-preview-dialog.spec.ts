import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { AttachmentPreviewKind } from '@shared/mail/attachment-preview-kind';
import { describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { AttachmentPreviewDialog } from './attachment-preview-dialog';

describe('AttachmentPreviewDialog', (): void => {
  async function show(data: unknown): Promise<ComponentFixture<AttachmentPreviewDialog>> {
    TestBed.configureTestingModule({
      providers: [
        { provide: DIALOG_DATA, useValue: data },
        { provide: DialogRef, useValue: { close: (): void => undefined } },
      ],
    });
    const fixture: ComponentFixture<AttachmentPreviewDialog> = TestBed.createComponent(AttachmentPreviewDialog);
    await fixture.whenStable();
    return fixture;
  }

  it('shows text as text, never as markup', async (): Promise<void> => {
    const fixture: ComponentFixture<AttachmentPreviewDialog> = await show({
      kind: AttachmentPreviewKind.Text,
      name: 'notes.txt',
      text: '<img src=x onerror=alert(1)>',
    });
    expect(hostElement(fixture).querySelector('img')).toBeNull();
    expect(hostElement(fixture).querySelector('[data-testid="attachment-preview-text"]')?.textContent).toBe(
      '<img src=x onerror=alert(1)>',
    );
  });

  it('shows a checked picture', async (): Promise<void> => {
    const fixture: ComponentFixture<AttachmentPreviewDialog> = await show({
      kind: AttachmentPreviewKind.Image,
      name: 'plan.png',
      dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
    });
    expect(hostElement(fixture).querySelector('img')?.getAttribute('src')).toBe('data:image/png;base64,iVBORw0KGgo=');
  });
});
