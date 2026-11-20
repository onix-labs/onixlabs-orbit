import { TestBed } from '@angular/core/testing';
import { MenuEntryKind } from '@shared/popups/menu-entry-kind';
import { PopupChoiceKind } from '@shared/popups/popup-choice-kind';
import { PopupKind } from '@shared/popups/popup-kind';
import { beforeEach, describe, expect, it } from 'vitest';

import { PopupBridge } from './popup-bridge';
import { PopupSession } from './popup-session';
import { PreviewPopupBridge } from './preview-popup-bridge';

describe('PopupSession', (): void => {
  let bridge: PreviewPopupBridge;
  let session: PopupSession;

  beforeEach((): void => {
    bridge = new PreviewPopupBridge();
    TestBed.configureTestingModule({ providers: [{ provide: PopupBridge, useValue: bridge }, PopupSession] });
    session = TestBed.inject(PopupSession);
  });

  it('answers with the sequence of what it is showing', (): void => {
    bridge.emit({
      kind: PopupKind.Menu,
      sequence: 4,
      label: 'Tab',
      entries: [{ kind: MenuEntryKind.Item, id: 'reload', label: 'Reload' }],
    });
    session.choose('reload');
    expect(bridge.choices).toEqual([{ sequence: 4, kind: PopupChoiceKind.Chosen, itemId: 'reload' }]);
  });

  it('reports its size only while it shows something', (): void => {
    session.reportSize(200, 100);
    bridge.emit({ kind: PopupKind.Notice, sequence: 2, message: 'Zoomed to 110%', buttons: [] });
    session.reportSize(200, 100);
    expect(bridge.sizes).toEqual([{ sequence: 2, width: 200, height: 100 }]);
  });

  it('says nothing once it has been hidden', (): void => {
    bridge.emit({ kind: PopupKind.Notice, sequence: 2, message: 'Hello', buttons: [] });
    bridge.emit(undefined);
    session.dismiss();
    expect(bridge.choices).toEqual([]);
  });
});
