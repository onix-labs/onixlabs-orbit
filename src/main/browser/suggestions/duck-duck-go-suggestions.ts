import type { AppLogger } from '../../logging/app-logger';
import type { HttpFetcher } from './http-fetcher';
import { parseOpenSearchSuggestions } from './parse-open-search-suggestions';
import { SearchSuggestionSource } from './search-suggestion-source';

const timeoutMs: number = 1500;

/**
 * DuckDuckGo's search suggestions, fetched by the main process in a session with no cookies, so
 * typing in the address bar never reaches a web page and carries nothing that identifies the user.
 * A slow or failed answer gives no suggestions rather than holding the list up.
 */
export class DuckDuckGoSuggestions extends SearchSuggestionSource {
  private current: AbortController | undefined = undefined;

  public constructor(
    private readonly fetcher: HttpFetcher,
    private readonly logger: AppLogger,
  ) {
    super();
  }

  public async suggest(text: string): Promise<ReadonlyArray<string>> {
    // A newer keystroke makes the previous request pointless.
    this.current?.abort();
    const controller: AbortController = new AbortController();
    this.current = controller;
    const timer: ReturnType<typeof setTimeout> = setTimeout((): void => {
      controller.abort();
    }, timeoutMs);
    try {
      const body: unknown = await this.fetcher.getJson(
        `https://duckduckgo.com/ac/?type=list&q=${encodeURIComponent(text)}`,
        controller.signal,
      );
      return parseOpenSearchSuggestions(body);
    } catch (error: unknown) {
      if (!controller.signal.aborted) {
        this.logger.debug('browser', `No search suggestions: ${error instanceof Error ? error.message : 'unknown'}`);
      }
      return [];
    } finally {
      clearTimeout(timer);
    }
  }
}
