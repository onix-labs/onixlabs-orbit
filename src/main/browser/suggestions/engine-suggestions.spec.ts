import { defaultSearchSettings } from '@shared/browser/default-search-settings';
import { SearchEngine } from '@shared/browser/search-engine';
import type { SearchSettings } from '@shared/browser/search-settings';
import { describe, expect, it } from 'vitest';

import { createSilentLogger } from '../../testing/create-silent-logger';
import { EngineSuggestions } from './engine-suggestions';
import { HttpFetcher } from './http-fetcher';

class RecordingFetcher extends HttpFetcher {
  public readonly asked: Array<string> = [];
  public answer: unknown = ['orb', ['orbit', 'orbital']];

  public async getJson(url: string): Promise<unknown> {
    this.asked.push(url);
    return Promise.resolve(this.answer);
  }
}

describe('EngineSuggestions', (): void => {
  it('asks the engine the user chose, as it is now', async (): Promise<void> => {
    const fetcher: RecordingFetcher = new RecordingFetcher();
    let settings: SearchSettings = defaultSearchSettings;
    const source: EngineSuggestions = new EngineSuggestions(
      fetcher,
      (): SearchSettings => settings,
      createSilentLogger(),
    );
    await expect(source.suggest('orb')).resolves.toEqual(['orbit', 'orbital']);
    settings = { ...settings, engine: SearchEngine.Google };
    await source.suggest('orb');
    expect(fetcher.asked).toEqual([
      'https://duckduckgo.com/ac/?type=list&q=orb',
      'https://suggestqueries.google.com/complete/search?client=firefox&q=orb',
    ]);
  });

  it('sends nothing for a custom engine', async (): Promise<void> => {
    const fetcher: RecordingFetcher = new RecordingFetcher();
    const source: EngineSuggestions = new EngineSuggestions(
      fetcher,
      (): SearchSettings => ({
        ...defaultSearchSettings,
        engine: SearchEngine.Custom,
        customUrl: 'https://s.example/?q=%s',
      }),
      createSilentLogger(),
    );
    await expect(source.suggest('orb')).resolves.toEqual([]);
    expect(fetcher.asked).toEqual([]);
  });

  it('reads an answer it does not understand as no suggestions', async (): Promise<void> => {
    const fetcher: RecordingFetcher = new RecordingFetcher();
    fetcher.answer = { results: [] };
    const source: EngineSuggestions = new EngineSuggestions(
      fetcher,
      (): SearchSettings => defaultSearchSettings,
      createSilentLogger(),
    );
    await expect(source.suggest('orb')).resolves.toEqual([]);
  });
});
