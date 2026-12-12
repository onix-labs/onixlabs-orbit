/**
 * Asks for the events whose title, location, notes or people contain some words.
 */
export interface SearchEventsRequest {
  readonly text: string;
}
