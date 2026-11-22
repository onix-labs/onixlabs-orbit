import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { DialogButtonRole } from '@shared/popups/dialog-button-role';
import { DialogFieldKind } from '@shared/popups/dialog-field-kind';
import type { DialogPopupContent } from '@shared/popups/dialog-popup-content';
import { PopupChoiceKind } from '@shared/popups/popup-choice-kind';
import { PopupKind } from '@shared/popups/popup-kind';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { PopupBridge } from '../../services/popup-bridge';
import { PopupSession } from '../../services/popup-session';
import { PreviewPopupBridge } from '../../services/preview-popup-bridge';
import { PopupDialog } from './popup-dialog';

describe('PopupDialog', (): void => {
  const content: DialogPopupContent = {
    kind: PopupKind.Dialog,
    sequence: 3,
    title: 'Bookmark',
    fields: [
      { id: 'title', kind: DialogFieldKind.Text, label: 'Name', value: 'Orbit', required: true },
      { id: 'remember', kind: DialogFieldKind.Checkbox, label: 'Remember', value: 'true' },
      { id: 'secret', kind: DialogFieldKind.Password, label: 'Password', value: 'hunter2' },
    ],
    buttons: [
      { id: 'cancel', label: 'Cancel', role: DialogButtonRole.Cancel },
      { id: 'save', label: 'Save', role: DialogButtonRole.Primary },
    ],
  };
  let bridge: PreviewPopupBridge;
  let fixture: ComponentFixture<PopupDialog>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewPopupBridge();
    TestBed.configureTestingModule({ providers: [{ provide: PopupBridge, useValue: bridge }, PopupSession] });
    bridge.emit(content);
    fixture = TestBed.createComponent(PopupDialog);
    fixture.componentRef.setInput('content', content);
    await fixture.whenStable();
  });

  it('submits the button and the fields', (): void => {
    queryByTestId(fixture, 'dialog-save')?.click();
    expect(bridge.choices).toEqual([
      {
        sequence: 3,
        kind: PopupChoiceKind.Submitted,
        result: { buttonId: 'save', values: { title: 'Orbit', secret: 'hunter2', remember: 'true' } },
      },
    ]);
  });

  it('never shows a password as typed', (): void => {
    const field: HTMLElement | undefined = queryByTestId(fixture, 'field-secret');
    expect(field?.querySelector('input')?.type).toBe('password');
    expect(queryByTestId(fixture, 'field-title')?.querySelector('input')?.type).toBe('text');
  });

  it('dismisses with the cancel button', (): void => {
    queryByTestId(fixture, 'dialog-cancel')?.click();
    expect(bridge.choices).toEqual([{ sequence: 3, kind: PopupChoiceKind.Dismissed }]);
  });
});
