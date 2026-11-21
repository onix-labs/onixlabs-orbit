import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { MenuEntryKind } from '@shared/popups/menu-entry-kind';
import type { MenuPopupContent } from '@shared/popups/menu-popup-content';
import { PopupChoiceKind } from '@shared/popups/popup-choice-kind';
import { PopupKind } from '@shared/popups/popup-kind';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { PopupBridge } from '../../services/popup-bridge';
import { PopupSession } from '../../services/popup-session';
import { PreviewPopupBridge } from '../../services/preview-popup-bridge';
import { PopupMenu } from './popup-menu';

describe('PopupMenu', (): void => {
  const content: MenuPopupContent = {
    kind: PopupKind.Menu,
    sequence: 7,
    label: 'Page',
    entries: [
      { kind: MenuEntryKind.Item, id: 'back', label: 'Back', icon: 'arrow-left' },
      { kind: MenuEntryKind.Separator, id: 'line', label: '' },
      { kind: MenuEntryKind.Item, id: 'forward', label: 'Forward', disabled: true },
      { kind: MenuEntryKind.Item, id: 'pin', label: 'Pin', checked: true },
      {
        kind: MenuEntryKind.Item,
        id: 'tab:tab-2',
        label: 'Page B',
        imageUrl: 'https://b.example/favicon.ico',
        action: { id: 'close:tab-2', label: 'Close Page B', icon: 'x' },
      },
    ],
  };
  let bridge: PreviewPopupBridge;
  let fixture: ComponentFixture<PopupMenu>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewPopupBridge();
    TestBed.configureTestingModule({ providers: [{ provide: PopupBridge, useValue: bridge }, PopupSession] });
    bridge.emit(content);
    fixture = TestBed.createComponent(PopupMenu);
    fixture.componentRef.setInput('content', content);
    await fixture.whenStable();
  });

  it('reports the chosen item', (): void => {
    queryByTestId(fixture, 'menu-item-back')?.click();
    expect(bridge.choices).toEqual([{ sequence: 7, kind: PopupChoiceKind.Chosen, itemId: 'back' }]);
  });

  it('does not choose a disabled item', (): void => {
    queryByTestId(fixture, 'menu-item-forward')?.click();
    expect(bridge.choices).toEqual([]);
  });

  it('marks an option that is on', (): void => {
    expect(queryByTestId(fixture, 'menu-item-pin')?.getAttribute('aria-checked')).toBe('true');
  });

  it('shows a picture, and reports its second button, also pressed with Delete', (): void => {
    const item: HTMLElement | undefined = queryByTestId(fixture, 'menu-item-tab:tab-2');
    expect(item?.querySelector('img')?.getAttribute('src')).toBe('https://b.example/favicon.ico');
    queryByTestId(fixture, 'menu-action-close:tab-2')?.click();
    item?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }));
    expect(bridge.choices).toEqual([
      { sequence: 7, kind: PopupChoiceKind.Chosen, itemId: 'close:tab-2' },
      { sequence: 7, kind: PopupChoiceKind.Chosen, itemId: 'close:tab-2' },
    ]);
  });
});
