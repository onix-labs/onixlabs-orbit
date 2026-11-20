import type { Suggestion } from '@shared/popups/suggestion';
import { SuggestionKind } from '@shared/popups/suggestion-kind';
import { resolveAddress } from '@shared/browser/resolve-address';

import type { VisitedPage } from '../history/visited-page';
import type { SuggestionCandidates } from './suggestion-candidates';

const most: number = 8;

/**
 * Orders the address bar's suggestions: first what was typed (as an address when it looks like one,
 * else as a search), then bookmarks and history pages that match, then the search engine's phrases.
 * Each address appears once.
 * @param input What was typed.
 * @param searchUrl The search page, with `%s` where the words go.
 * @param candidates What each source suggested.
 * @returns Returns at most eight suggestions.
 */
export function rankSuggestions(
  input: string,
  searchUrl: string,
  candidates: SuggestionCandidates,
): ReadonlyArray<Suggestion> {
  const text: string = input.trim();
  if (text === '') {
    return [];
  }
  const resolved: string = resolveAddress(text, searchUrl);
  const isSearch: boolean = resolved === searchUrl.replace('%s', encodeURIComponent(text));
  const ranked: Array<Suggestion> = [
    isSearch
      ? { kind: SuggestionKind.Search, title: text, url: resolved }
      : { kind: SuggestionKind.Address, title: resolved, url: resolved },
  ];
  const seen: Set<string> = new Set<string>([resolved]);
  const add: (suggestion: Suggestion) => void = (suggestion: Suggestion): void => {
    if (!seen.has(suggestion.url) && ranked.length < most) {
      seen.add(suggestion.url);
      ranked.push(suggestion);
    }
  };
  for (const bookmark of candidates.bookmarks.slice(0, 3)) {
    add({ kind: SuggestionKind.Bookmark, title: bookmark.title, url: bookmark.url });
  }
  for (const page of candidates.history.slice(0, 3)) {
    add({ kind: SuggestionKind.History, title: titleOf(page), url: page.url });
  }
  for (const phrase of candidates.phrases) {
    if (phrase.toLowerCase() !== text.toLowerCase()) {
      add({ kind: SuggestionKind.Search, title: phrase, url: searchUrl.replace('%s', encodeURIComponent(phrase)) });
    }
  }
  return ranked;
}

function titleOf(page: VisitedPage): string {
  return page.title === '' ? page.url : page.title;
}
