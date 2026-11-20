import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { MenuEntryKind } from '@shared/popups/menu-entry-kind';
import { PopupChoiceKind } from '@shared/popups/popup-choice-kind';
import { PopupKind } from '@shared/popups/popup-kind';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { PopupBridge } from '../../services/popup-bridge';
import { PopupSession } from '../../services/popup-session';
import { PreviewPopupBridge } from '../../services/preview-popup-bridge';
import { PopupPage } from './popup-page';

describe('PopupPage', (): void => {
  let bridge: PreviewPopupBridge;
  let fixture: ComponentFixture<PopupPage>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewPopupBridge();
    TestBed.configureTestingModule({ providers: [{ provide: PopupBridge, useValue: bridge }, PopupSession] });
    fixture = TestBed.createComponent(PopupPage);
    await fixture.whenStable();
  });

  it('draws nothing while hidden', (): void => {
    expect(hostElement(fixture).querySelector('[role="menu"]')).toBeNull();
  });

  it('draws a menu when one arrives', async (): Promise<void> => {
    bridge.emit({
      kind: PopupKind.Menu,
      sequence: 1,
      label: 'Tab',
      entries: [{ kind: MenuEntryKind.Item, id: 'reload', label: 'Reload Tab' }],
    });
    await fixture.whenStable();
    expect(hostElement(fixture).querySelector('[role="menu"]')?.getAttribute('aria-label')).toBe('Tab');
  });

  it('dismisses on Escape', async (): Promise<void> => {
    bridge.emit({
      kind: PopupKind.Menu,
      sequence: 4,
      label: 'Tab',
      entries: [{ kind: MenuEntryKind.Item, id: 'a', label: 'A' }],
    });
    await fixture.whenStable();
    hostElement(fixture).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(bridge.choices.at(-1)).toEqual({ sequence: 4, kind: PopupChoiceKind.Dismissed });
  });
});
