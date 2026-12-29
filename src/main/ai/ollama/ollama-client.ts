/* eslint-disable @typescript-eslint/naming-convention -- The interfaces here mirror the provider's snake_case wire format. */
import type { OllamaModel } from '@shared/ai/ollama-model';
import * as z from 'zod';
import type { ZodSafeParseResult, ZodType } from 'zod';

import type { FetchFunction } from '../providers/fetch-function';
import { ProviderError } from '../providers/provider-error';
import { readErrorMessage } from '../providers/read-error-message';
import { readJsonLines } from '../providers/read-json-lines';
import type { OllamaPullProgress } from './ollama-pull-progress';

interface VersionBody {
  readonly version: string;
}

interface TagEntry {
  readonly name: string;
  readonly size?: number | undefined;
  readonly modified_at?: string | undefined;
}

interface TagsBody {
  readonly models: ReadonlyArray<TagEntry>;
}

interface PullLine {
  readonly status?: string | undefined;
  readonly total?: number | undefined;
  readonly completed?: number | undefined;
  readonly error?: string | undefined;
}

const versionSchema: ZodType<VersionBody> = z.looseObject({ version: z.string() });
const tagsSchema: ZodType<TagsBody> = z.looseObject({
  models: z.array(z.looseObject({ name: z.string(), size: z.number().optional(), modified_at: z.string().optional() })),
});
const pullLineSchema: ZodType<PullLine> = z.looseObject({
  status: z.string().optional(),
  total: z.number().optional(),
  completed: z.number().optional(),
  error: z.string().optional(),
});

/**
 * Ollama's own REST API on this computer: whether it runs, its models, downloads and deletes.
 */
export class OllamaClient {
  public readonly baseUrl: string;

  public constructor(
    baseUrl: string,
    private readonly fetch: FetchFunction,
  ) {
    this.baseUrl = baseUrl.replace(/\/+$/, '').replace(/\/v1$/, '');
  }

  /**
   * @param signal Stops the request.
   * @returns Returns the running server's version, or `undefined` when no server answers.
   */
  public async version(signal: AbortSignal): Promise<string | undefined> {
    try {
      const response: Response = await this.fetch(`${this.baseUrl}/api/version`, { method: 'GET', signal });
      if (!response.ok) {
        return undefined;
      }
      const body: ZodSafeParseResult<VersionBody> = versionSchema.safeParse(await response.json());
      return body.success ? body.data.version : undefined;
    } catch {
      return undefined;
    }
  }

  public async listModels(signal: AbortSignal): Promise<ReadonlyArray<OllamaModel>> {
    const response: Response = await this.fetch(`${this.baseUrl}/api/tags`, { method: 'GET', signal });
    if (!response.ok) {
      throw new ProviderError(await readErrorMessage(response), response.status);
    }
    const body: ZodSafeParseResult<TagsBody> = tagsSchema.safeParse(await response.json());
    if (!body.success) {
      throw new ProviderError('Ollama sent a model list Orbit could not read.', undefined);
    }
    return body.data.models.map((entry: TagEntry): OllamaModel => ({
      name: entry.name,
      sizeBytes: entry.size ?? 0,
      modifiedAt: entry.modified_at ?? '',
    }));
  }

  public async *pull(model: string, signal: AbortSignal): AsyncGenerator<OllamaPullProgress> {
    const response: Response = await this.fetch(`${this.baseUrl}/api/pull`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model, stream: true }),
      signal,
    });
    if (!response.ok || response.body === null) {
      throw new ProviderError(await readErrorMessage(response), response.status);
    }
    for await (const value of readJsonLines(response.body)) {
      const line: ZodSafeParseResult<PullLine> = pullLineSchema.safeParse(value);
      if (!line.success) {
        continue;
      }
      if (line.data.error !== undefined) {
        throw new ProviderError(`Ollama could not download ${model}: ${line.data.error}`, undefined);
      }
      yield { status: line.data.status ?? '', completed: line.data.completed ?? 0, total: line.data.total ?? 0 };
    }
  }

  public async delete(model: string, signal: AbortSignal): Promise<void> {
    const response: Response = await this.fetch(`${this.baseUrl}/api/delete`, {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model }),
      signal,
    });
    if (!response.ok) {
      throw new ProviderError(await readErrorMessage(response), response.status);
    }
  }
}
