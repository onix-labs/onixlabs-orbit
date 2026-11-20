import type { SuggestionId } from './suggestion-id';

/**
 * Names one suggestion.
 */
export interface SuggestionRequest {
  readonly id: SuggestionId;
}
