import { describe, expect, it } from 'vitest';

import type { OllamaModel } from '@shared/ai/ollama-model';

import type { FetchFunction } from '../providers/fetch-function';
import { streamOf } from '../testing/stream-of';
import { OllamaClient } from './ollama-client';
import type { OllamaPullProgress } from './ollama-pull-progress';

describe('OllamaClient', (): void => {
  it('detects a running server, and none', async (): Promise<void> => {
    const running: FetchFunction = async (): Promise<Response> =>
      Promise.resolve(Response.json({ version: '0.32.14' }));
    const absent: FetchFunction = async (): Promise<Response> => Promise.reject(new TypeError('fetch failed'));
    const signal: AbortSignal = new AbortController().signal;
    await expect(new OllamaClient('http://127.0.0.1:11434', running).version(signal)).resolves.toBe('0.32.14');
    await expect(new OllamaClient('http://127.0.0.1:11434', absent).version(signal)).resolves.toBeUndefined();
  });

  it('lists models from /api/tags', async (): Promise<void> => {
    const urls: Array<string> = [];
    const fetch: FetchFunction = async (url: string): Promise<Response> => {
      urls.push(url);
      return Promise.resolve(
        Response.json({ models: [{ name: 'llama3.2:3b', size: 2019393189, modified_at: '2026-11-01T00:00:00Z' }] }),
      );
    };
    const models: ReadonlyArray<OllamaModel> = await new OllamaClient('http://127.0.0.1:11434/v1/', fetch).listModels(
      new AbortController().signal,
    );
    expect(urls).toEqual(['http://127.0.0.1:11434/api/tags']);
    expect(models).toEqual([{ name: 'llama3.2:3b', sizeBytes: 2019393189, modifiedAt: '2026-11-01T00:00:00Z' }]);
  });

  it('streams pull progress and fails on an error line', async (): Promise<void> => {
    const fetch: FetchFunction = async (): Promise<Response> =>
      Promise.resolve(
        new Response(
          streamOf([
            '{"status":"pulling manifest"}\n{"status":"downloading","total":100,',
            '"completed":40}\n{"error":"disk full"}\n',
          ]),
        ),
      );
    const seen: Array<OllamaPullProgress> = [];
    const pulling: Promise<void> = (async (): Promise<void> => {
      for await (const progress of new OllamaClient('http://127.0.0.1:11434', fetch).pull(
        'llama3.2:3b',
        new AbortController().signal,
      )) {
        seen.push(progress);
      }
    })();
    await expect(pulling).rejects.toThrow('disk full');
    expect(seen).toEqual([
      { status: 'pulling manifest', completed: 0, total: 0 },
      { status: 'downloading', completed: 40, total: 100 },
    ]);
  });
});
