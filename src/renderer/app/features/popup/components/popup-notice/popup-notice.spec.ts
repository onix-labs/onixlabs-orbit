import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { DialogButtonRole } from '@shared/popups/dialog-button-role';
import type { NoticePopupContent } from '@shared/popups/notice-popup-content';
import { PopupChoiceKind } from '@shared/popups/popup-choice-kind';
import { PopupKind } from '@shared/popups/popup-kind';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { PopupBridge } from '../../services/popup-bridge';
import { PopupSession } from '../../services/popup-session';
import { PreviewPopupBridge } from '../../services/preview-popup-bridge';
import { PopupNotice } from './popup-notice';

describe('PopupNotice', (): void => {
  const content: NoticePopupContent = {
    kind: PopupKind.Notice,
    sequence: 5,
    message: 'Zoomed to 110%',
    buttons: [{ id: 'reset', label: 'Reset', role: DialogButtonRole.Secondary }],
  };
  let bridge: PreviewPopupBridge;
  let fixture: ComponentFixture<PopupNotice>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewPopupBridge();
    TestBed.configureTestingModule({ providers: [{ provide: PopupBridge, useValue: bridge }, PopupSession] });
    bridge.emit(content);
    fixture = TestBed.createComponent(PopupNotice);
    fixture.componentRef.setInput('content', content);
    await fixture.whenStable();
  });

  it('reports the button that was pressed', (): void => {
    queryByTestId(fixture, 'notice-reset')?.click();
    expect(bridge.choices).toEqual([{ sequence: 5, kind: PopupChoiceKind.Chosen, itemId: 'reset' }]);
  });
});
