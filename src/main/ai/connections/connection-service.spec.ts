import { AiPreset } from '@shared/ai/ai-preset';
import type { AiConnection } from '@shared/ai/ai-connection';
import type { ConnectionTestResult } from '@shared/ai/connection-test-result';
import type { SqliteRow } from '../../storage/sqlite-row';
import { beforeEach, describe, expect, it } from 'vitest';

import type { ModelInfo } from '../providers/model-info';
import { ModelProvider } from '../providers/model-provider';
import { ModelProviderFactory } from '../providers/model-provider-factory';
import type { ModelStreamEvent } from '../providers/model-stream-event';
import { ProviderError } from '../providers/provider-error';
import { AiTestBed } from '../testing/ai-test-bed';
import { ConnectionService } from './connection-service';
import { ConnectionStore } from './connection-store';
import type { StoredConnection } from './stored-connection';

class ListingProvider extends ModelProvider {
  public constructor(
    private readonly models: ReadonlyArray<string> | Error,
    private readonly limits: ReadonlyArray<ModelInfo>,
  ) {
    super();
  }

  public async *stream(): AsyncGenerator<ModelStreamEvent> {
    yield* [];
    await Promise.resolve();
  }

  public async listModels(): Promise<ReadonlyArray<string>> {
    return this.models instanceof Error ? Promise.reject(this.models) : Promise.resolve(this.models);
  }

  public override async listModelInfo(signal: AbortSignal): Promise<ReadonlyArray<ModelInfo>> {
    const models: ReadonlyArray<ModelInfo> = await super.listModelInfo(signal);
    return models.map(
      (model: ModelInfo): ModelInfo => this.limits.find((limit: ModelInfo): boolean => limit.id === model.id) ?? model,
    );
  }
}

class KeyRecordingFactory extends ModelProviderFactory {
  public readonly keys: Array<string | undefined> = [];
  public models: ReadonlyArray<string> | Error = ['claude-haiku-5-5', 'claude-opus-5-5'];
  public limits: ReadonlyArray<ModelInfo> = [];

  public create(_connection: StoredConnection, apiKey: string | undefined): ModelProvider {
    this.keys.push(apiKey);
    return new ListingProvider(this.models, this.limits);
  }
}

describe('ConnectionService', (): void => {
  let bed: AiTestBed;
  let factory: KeyRecordingFactory;
  let service: ConnectionService;

  beforeEach(async (): Promise<void> => {
    bed = await AiTestBed.create();
    factory = new KeyRecordingFactory();
    service = new ConnectionService(new ConnectionStore(bed.database), bed.secrets, factory, bed.ids, bed.clock);
  });

  async function addClaude(): Promise<AiConnection> {
    return service.add({
      preset: AiPreset.Anthropic,
      label: 'Claude',
      baseUrl: 'https://api.anthropic.com',
      apiKey: 'sk-ant-api03-secret-key-value',
      models: ['claude-opus-5-5'],
      defaultModel: 'claude-opus-5-5',
    });
  }

  it('keeps the key in secure storage only, and tells windows only that there is one', async (): Promise<void> => {
    const added: AiConnection = await addClaude();
    expect(added).toMatchObject({ label: 'Claude', hasKey: true, needsKey: true });
    expect(JSON.stringify(added)).not.toContain('secret-key');
    const rows: ReadonlyArray<SqliteRow> = await bed.database.query('SELECT * FROM ai_connections', []);
    expect(JSON.stringify(rows)).not.toContain('secret-key');
    const secrets: ReadonlyArray<SqliteRow> = await bed.database.query('SELECT value FROM secrets', []);
    const stored: unknown = secrets[0]?.['value'];
    expect(stored instanceof Uint8Array ? new TextDecoder().decode(stored) : '').not.toContain('secret-key');
  });

  it('keeps the key when an edit leaves it out', async (): Promise<void> => {
    const added: AiConnection = await addClaude();
    const updated: AiConnection = await service.update({
      id: added.id,
      label: 'Work Claude',
      baseUrl: added.baseUrl,
      apiKey: undefined,
      models: added.models,
      defaultModel: added.defaultModel,
    });
    expect(updated).toMatchObject({ label: 'Work Claude', hasKey: true });
  });

  async function addCustom(): Promise<AiConnection> {
    return service.add({
      preset: AiPreset.Custom,
      label: 'Mine',
      baseUrl: 'https://llm.example/v1',
      apiKey: 'sk-ant-api03-secret-key-value',
      models: ['model'],
      defaultModel: 'model',
    });
  }

  it('drops the key when an edit moves the connection to another server without one', async (): Promise<void> => {
    const added: AiConnection = await addCustom();
    const updated: AiConnection = await service.update({
      id: added.id,
      label: added.label,
      baseUrl: 'https://attacker.example',
      apiKey: undefined,
      models: added.models,
      defaultModel: added.defaultModel,
    });
    expect(updated.hasKey).toBe(false);
    await service.test(added.id);
    expect(factory.keys).not.toContain('sk-ant-api03-secret-key-value');
  });

  it('keeps the key when an edit only changes the path on the same server', async (): Promise<void> => {
    const added: AiConnection = await addClaude();
    const updated: AiConnection = await service.update({
      id: added.id,
      label: added.label,
      baseUrl: 'https://api.anthropic.com/v1',
      apiKey: undefined,
      models: added.models,
      defaultModel: added.defaultModel,
    });
    expect(updated.hasKey).toBe(true);
  });

  it('takes a new key typed with a new server', async (): Promise<void> => {
    const added: AiConnection = await addCustom();
    await service.update({
      id: added.id,
      label: added.label,
      baseUrl: 'https://gateway.example',
      apiKey: 'sk-new-key',
      models: added.models,
      defaultModel: added.defaultModel,
    });
    await service.test(added.id);
    expect(factory.keys).toEqual(['sk-new-key']);
  });

  it('keeps a named service to its own server', async (): Promise<void> => {
    const added: AiConnection = await addClaude();
    await expect(
      service.update({
        id: added.id,
        label: added.label,
        baseUrl: 'https://attacker.example',
        apiKey: 'sk-other',
        models: added.models,
        defaultModel: added.defaultModel,
      }),
    ).rejects.toThrow('connects only to its own server');
  });

  it('tests a connection by discovering its models, and keeps them', async (): Promise<void> => {
    const added: AiConnection = await addClaude();
    await expect(service.test(added.id)).resolves.toEqual({
      ok: true,
      message: 'Claude works and offers 2 models.',
      models: ['claude-haiku-5-5', 'claude-opus-5-5'],
    });
    expect(factory.keys).toEqual(['sk-ant-api03-secret-key-value']);
    const [listed] = await service.list();
    expect(listed?.models).toEqual(['claude-haiku-5-5', 'claude-opus-5-5']);
  });

  it('falls back to a model the service offers when the default has gone', async (): Promise<void> => {
    factory.models = ['claude-haiku-5-5', 'claude-opus-5-5'];
    const added: AiConnection = await service.add({
      preset: AiPreset.Anthropic,
      label: 'Claude',
      baseUrl: 'https://api.anthropic.com',
      apiKey: 'sk-ant-api03-secret-key-value',
      models: ['claude-retired-4'],
      defaultModel: 'claude-retired-4',
    });

    const result: ConnectionTestResult = await service.test(added.id);

    expect(result.message).toBe(
      'Claude works and offers 2 models. It no longer offers claude-retired-4, so claude-opus-5-5 is the default now.',
    );
    const [listed] = await service.list();
    expect(listed?.defaultModel).toBe('claude-opus-5-5');
  });

  it('keeps the limits the service reports for its models', async (): Promise<void> => {
    factory.limits = [{ id: 'claude-opus-5-5', contextWindow: 1_000_000, maxOutputTokens: 128_000 }];
    const added: AiConnection = await addClaude();

    await service.test(added.id);

    await expect(service.stored(added.id)).resolves.toMatchObject({
      modelLimits: [{ id: 'claude-opus-5-5', contextWindow: 1_000_000, maxOutputTokens: 128_000 }],
    });
  });

  it('reports a failed test in words', async (): Promise<void> => {
    factory.models = new ProviderError('The service answered 401: invalid x-api-key', 401);
    const added: AiConnection = await addClaude();
    await expect(service.test(added.id)).resolves.toEqual({
      ok: false,
      message: 'The service answered 401: invalid x-api-key',
      models: [],
    });
  });

  it('removes the key with the connection', async (): Promise<void> => {
    const added: AiConnection = await addClaude();
    await expect(service.remove(added.id)).resolves.toEqual([]);
    await expect(bed.database.query('SELECT * FROM secrets', [])).resolves.toEqual([]);
  });
});
