import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { PopupChoiceKind } from '@shared/popups/popup-choice-kind';
import { PopupKind } from '@shared/popups/popup-kind';
import { SuggestionKind } from '@shared/popups/suggestion-kind';
import type { SuggestionsPopupContent } from '@shared/popups/suggestions-popup-content';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { PopupBridge } from '../../services/popup-bridge';
import { PopupSession } from '../../services/popup-session';
import { PreviewPopupBridge } from '../../services/preview-popup-bridge';
import { PopupSuggestions } from './popup-suggestions';

describe('PopupSuggestions', (): void => {
  const content: SuggestionsPopupContent = {
    kind: PopupKind.Suggestions,
    sequence: 9,
    width: 400,
    selectedIndex: 1,
    suggestions: [
      { kind: SuggestionKind.Search, title: 'orbit', url: 'https://duckduckgo.com/?q=orbit' },
      { kind: SuggestionKind.History, title: 'Orbit', url: 'https://orbit.example/' },
    ],
  };
  let bridge: PreviewPopupBridge;
  let fixture: ComponentFixture<PopupSuggestions>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewPopupBridge();
    TestBed.configureTestingModule({ providers: [{ provide: PopupBridge, useValue: bridge }, PopupSession] });
    bridge.emit(content);
    fixture = TestBed.createComponent(PopupSuggestions);
    fixture.componentRef.setInput('content', content);
    await fixture.whenStable();
  });

  it('marks the selected row', (): void => {
    expect(queryByTestId(fixture, 'suggestion-1')?.getAttribute('aria-selected')).toBe('true');
  });

  it('chooses a suggestion by its index', (): void => {
    queryByTestId(fixture, 'suggestion-0')?.click();
    expect(bridge.choices).toEqual([{ sequence: 9, kind: PopupChoiceKind.Chosen, itemId: '0' }]);
  });
});
