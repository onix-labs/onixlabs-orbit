import type { SearchSettings } from '@shared/browser/search-settings';
import { suggestionUrlOf } from '@shared/browser/suggestion-url-of';

import type { AppLogger } from '../../logging/app-logger';
import type { HttpFetcher } from './http-fetcher';
import { parseOpenSearchSuggestions } from './parse-open-search-suggestions';
import { SearchSuggestionSource } from './search-suggestion-source';

const timeoutMs: number = 1500;

/**
 * Search suggestions from the engine the user chose, fetched by the main process in a session with
 * no cookies, so typing in the address bar never reaches a web page and carries nothing that
 * identifies the user. An engine with no suggestions (Startpage, a custom one) is asked nothing. A
 * slow or failed answer gives no suggestions rather than holding the list up.
 */
export class EngineSuggestions extends SearchSuggestionSource {
  private current: AbortController | undefined = undefined;

  public constructor(
    private readonly fetcher: HttpFetcher,
    private readonly settings: () => SearchSettings,
    private readonly logger: AppLogger,
  ) {
    super();
  }

  public async suggest(text: string): Promise<ReadonlyArray<string>> {
    // A newer keystroke makes the previous request pointless.
    this.current?.abort();
    const url: string | undefined = suggestionUrlOf(this.settings().engine, text);
    if (url === undefined) {
      return [];
    }
    const controller: AbortController = new AbortController();
    this.current = controller;
    const timer: ReturnType<typeof setTimeout> = setTimeout((): void => {
      controller.abort();
    }, timeoutMs);
    try {
      return parseOpenSearchSuggestions(await this.fetcher.getJson(url, controller.signal));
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
