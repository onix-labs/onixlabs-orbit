import type { Suggestion } from '../popups/suggestion';

/**
 * Receives the suggestion the user clicked under the address bar.
 */
export type SuggestionListener = (suggestion: Suggestion) => void;
