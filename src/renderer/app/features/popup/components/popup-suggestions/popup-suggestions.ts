import { ChangeDetectionStrategy, Component, input, type InputSignal } from '@angular/core';
import { Icon } from '@pebble/components/icon/icon';
import type { Suggestion } from '@shared/popups/suggestion';
import { SuggestionKind } from '@shared/popups/suggestion-kind';
import type { SuggestionsPopupContent } from '@shared/popups/suggestions-popup-content';

import { PopupSession } from '../../services/popup-session';

/**
 * The address bar's suggestions, under the address bar. Clicking one chooses it; the keyboard stays
 * in the address bar, which moves the selection.
 */
@Component({
  selector: 'app-popup-suggestions',
  imports: [Icon],
  templateUrl: './popup-suggestions.html',
  styleUrl: './popup-suggestions.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopupSuggestions {
  public readonly content: InputSignal<SuggestionsPopupContent> = input.required<SuggestionsPopupContent>();

  public constructor(private readonly session: PopupSession) {}

  protected iconFor(suggestion: Suggestion): string {
    switch (suggestion.kind) {
      case SuggestionKind.Address:
        return 'world';
      case SuggestionKind.Search:
        return 'search';
      case SuggestionKind.History:
        return 'history';
      case SuggestionKind.Bookmark:
        return 'star';
      case SuggestionKind.Tab:
        return 'app-window';
    }
  }

  protected choose(index: number): void {
    this.session.choose(String(index));
  }
}
