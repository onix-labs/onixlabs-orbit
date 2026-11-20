import type { Suggestion } from './suggestion';

/**
 * Receives the open suggestions, whenever they change.
 */
export type SuggestionsChangedListener = (suggestions: ReadonlyArray<Suggestion>) => void;
