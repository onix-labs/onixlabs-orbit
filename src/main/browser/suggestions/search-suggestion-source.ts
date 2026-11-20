/**
 * Asks a search engine what people search for that starts with the words typed.
 */
export abstract class SearchSuggestionSource {
  /**
   * @param text What was typed.
   * @returns Returns the phrases, best first; none when the search engine could not be reached.
   */
  public abstract suggest(text: string): Promise<ReadonlyArray<string>>;
}
