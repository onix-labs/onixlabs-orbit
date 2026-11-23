import type { Suggestion } from '@shared/popups/suggestion';
import { SuggestionKind } from '@shared/popups/suggestion-kind';
import { resolveAddress } from '@shared/browser/resolve-address';
import { matchSearchShortcut } from '@shared/browser/match-search-shortcut';
import { resolveInput } from '@shared/browser/resolve-input';
import type { SearchShortcut } from '@shared/browser/search-shortcut';
import type { SearchShortcutMatch } from '@shared/browser/search-shortcut-match';

import type { BookmarkMatch } from './bookmark-match';
import { inlineCompletion } from './inline-completion';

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
  shortcuts: ReadonlyArray<SearchShortcut> = [],
): ReadonlyArray<Suggestion> {
  const text: string = input.trim();
  if (text === '') {
    return [];
  }
  const first: Suggestion = firstSuggestion(input, text, searchUrl, candidates, shortcuts);
  const ranked: Array<Suggestion> = [first];
  const seen: Set<string> = new Set<string>([first.url]);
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

// What was typed: a search shortcut's search, else the address it completes to, else the address
// or search it is.
function firstSuggestion(
  input: string,
  text: string,
  searchUrl: string,
  candidates: SuggestionCandidates,
  shortcuts: ReadonlyArray<SearchShortcut>,
): Suggestion {
  const shortcut: SearchShortcutMatch | undefined = matchSearchShortcut(text, shortcuts);
  if (shortcut !== undefined) {
    return {
      kind: SuggestionKind.Search,
      title: `Search ${shortcut.shortcut.name} for ${shortcut.words}`,
      url: resolveInput(text, searchUrl, shortcuts),
    };
  }
  const completion: { readonly text: string; readonly url: string } | undefined = inlineCompletion(input.trimStart(), [
    ...candidates.history.map((page: VisitedPage): string => page.url),
    ...candidates.bookmarks.map((bookmark: BookmarkMatch): string => bookmark.url),
  ]);
  if (completion !== undefined) {
    return { kind: SuggestionKind.Address, title: completion.url, url: completion.url, inline: completion.text };
  }
  const resolved: string = resolveAddress(text, searchUrl);
  const isSearch: boolean = resolved === searchUrl.replace('%s', encodeURIComponent(text));
  return isSearch
    ? { kind: SuggestionKind.Search, title: text, url: resolved }
    : { kind: SuggestionKind.Address, title: resolved, url: resolved };
}

function titleOf(page: VisitedPage): string {
  return page.title === '' ? page.url : page.title;
}
