/**
 * A list offered while a `/list` token is being typed in quick add: its name, and the whole line
 * as it reads once the suggestion is taken.
 */
export interface ListSuggestion {
  readonly name: string;
  readonly text: string;
}
