import type { AddConnectionRequest } from '@shared/ai/add-connection-request';
import type { AiConnection } from '@shared/ai/ai-connection';
import type { AiConnectionId } from '@shared/ai/ai-connection-id';
import type { AiPresetInfo } from '@shared/ai/ai-preset-info';
import type { ConnectionTestResult } from '@shared/ai/connection-test-result';
import type { AiPreset } from '@shared/ai/ai-preset';
import { findAiPreset } from '@shared/ai/find-ai-preset';
import { isAllowedPresetAddress } from '@shared/ai/is-allowed-preset-address';
import { isSameAiServer } from '@shared/ai/is-same-ai-server';
import type { UpdateConnectionRequest } from '@shared/ai/update-connection-request';
import { redactSecrets } from '@shared/redaction/redact-secrets';

import type { SecretStore } from '../../secrets/secret-store';
import { AiSetupError } from '../ai-setup-error';
import type { IdSource } from '../ids/id-source';
import type { ModelInfo } from '../providers/model-info';
import type { ModelProvider } from '../providers/model-provider';
import type { ModelProviderFactory } from '../providers/model-provider-factory';
import type { Clock } from '../time/clock';
import { connectionKeyName } from './connection-key-name';
import type { ConnectionStore } from './connection-store';
import type { StoredConnection } from './stored-connection';

const testTimeoutMs: number = 15000;

/**
 * Adds, edits, tests and removes connections. The key goes to the secret store and stays in the
 * main process: windows only ever learn whether a connection has one.
 */
export class ConnectionService {
  public constructor(
    private readonly store: ConnectionStore,
    private readonly secrets: SecretStore,
    private readonly factory: ModelProviderFactory,
    private readonly ids: IdSource,
    private readonly clock: Clock,
  ) {}

  public async list(): Promise<ReadonlyArray<AiConnection>> {
    const stored: ReadonlyArray<StoredConnection> = await this.store.list();
    return Promise.all(
      stored.map(async (connection: StoredConnection): Promise<AiConnection> => this.toPublic(connection)),
    );
  }

  public async stored(id: AiConnectionId): Promise<StoredConnection | undefined> {
    return this.store.get(id);
  }

  public async add(request: AddConnectionRequest): Promise<AiConnection> {
    const preset: AiPresetInfo = findAiPreset(request.preset);
    this.checkAddress(preset.preset, request.baseUrl);
    const connection: StoredConnection = {
      id: this.ids.connection(),
      preset: preset.preset,
      kind: preset.kind,
      label: request.label,
      baseUrl: request.baseUrl,
      models: this.withDefault(request.models, request.defaultModel),
      defaultModel: request.defaultModel,
      modelLimits: [],
    };
    if (request.apiKey !== undefined) {
      await this.secrets.save(connectionKeyName(connection.id), request.apiKey);
    }
    await this.store.save(connection, this.clock.now().toISOString());
    return this.toPublic(connection);
  }

  public async update(request: UpdateConnectionRequest): Promise<AiConnection> {
    const current: StoredConnection = await this.require(request.id);
    this.checkAddress(current.preset, request.baseUrl);
    const connection: StoredConnection = {
      ...current,
      label: request.label,
      baseUrl: request.baseUrl,
      models: this.withDefault(request.models, request.defaultModel),
      defaultModel: request.defaultModel,
    };
    if (request.apiKey !== undefined) {
      await this.secrets.save(connectionKeyName(connection.id), request.apiKey);
    } else if (!isSameAiServer(current.baseUrl, request.baseUrl)) {
      // A key only ever goes to the server it was typed for; otherwise anything able to edit a
      // connection could redirect the key to a server of its choosing.
      await this.secrets.delete(connectionKeyName(connection.id));
    }
    await this.store.save(connection, this.clock.now().toISOString());
    return this.toPublic(connection);
  }

  public async remove(id: AiConnectionId): Promise<ReadonlyArray<AiConnection>> {
    await this.secrets.delete(connectionKeyName(id));
    await this.store.remove(id);
    return this.list();
  }

  /**
   * Asks the service for its models, which proves the address and key work, and keeps the list
   * with the limits the service reports for them. The live list replaces the suggested one: a
   * default model the service no longer offers falls back to the preset's suggestion when it is
   * offered, or else to the first model it offers. Only ever called when the user asks.
   * @param id The connection.
   * @returns Returns what happened, in words the settings page can show.
   */
  public async test(id: AiConnectionId): Promise<ConnectionTestResult> {
    const connection: StoredConnection = await this.require(id);
    let offered: ReadonlyArray<ModelInfo>;
    try {
      const provider: ModelProvider = await this.provider(connection);
      offered = await provider.listModelInfo(AbortSignal.timeout(testTimeoutMs));
    } catch (error: unknown) {
      return { ok: false, message: this.describe(error), models: [] };
    }
    const models: ReadonlyArray<string> = offered.map((model: ModelInfo): string => model.id).sort();
    if (models.length === 0) {
      return { ok: true, message: `${connection.label} answered, but offers no models yet.`, models };
    }
    const suggested: string = findAiPreset(connection.preset).defaultModel;
    const defaultModel: string =
      [connection.defaultModel, suggested].find((model: string): boolean => models.includes(model)) ?? models[0] ?? '';
    await this.store.save(
      {
        ...connection,
        models,
        defaultModel,
        modelLimits: offered.filter(
          (model: ModelInfo): boolean => model.contextWindow !== undefined || model.maxOutputTokens !== undefined,
        ),
      },
      this.clock.now().toISOString(),
    );
    const replaced: string =
      defaultModel === connection.defaultModel || connection.defaultModel === ''
        ? ''
        : ` It no longer offers ${connection.defaultModel}, so ${defaultModel} is the default now.`;
    return {
      ok: true,
      message: `${connection.label} works and offers ${String(models.length)} models.${replaced}`,
      models,
    };
  }

  /**
   * Builds the provider for a connection, with its key.
   * @param connection The connection.
   * @returns Returns the provider.
   */
  public async provider(connection: StoredConnection): Promise<ModelProvider> {
    const key: string | undefined = await this.secrets.read(connectionKeyName(connection.id));
    if (key === undefined && findAiPreset(connection.preset).needsKey) {
      throw new AiSetupError(`Add a key to ${connection.label} in Assistant settings.`);
    }
    return this.factory.create(connection, key);
  }

  private checkAddress(preset: AiPreset, baseUrl: string): void {
    if (!isAllowedPresetAddress(preset, baseUrl)) {
      throw new AiSetupError(
        `${findAiPreset(preset).label} connects only to its own server. Use Custom for another one.`,
      );
    }
  }

  private async require(id: AiConnectionId): Promise<StoredConnection> {
    const connection: StoredConnection | undefined = await this.store.get(id);
    if (connection === undefined) {
      throw new AiSetupError('That connection no longer exists.');
    }
    return connection;
  }

  private async toPublic(connection: StoredConnection): Promise<AiConnection> {
    const key: string | undefined = await this.secrets.read(connectionKeyName(connection.id));
    return {
      id: connection.id,
      preset: connection.preset,
      kind: connection.kind,
      label: connection.label,
      baseUrl: connection.baseUrl,
      models: connection.models,
      defaultModel: connection.defaultModel,
      needsKey: findAiPreset(connection.preset).needsKey,
      hasKey: key !== undefined,
    };
  }

  private withDefault(models: ReadonlyArray<string>, defaultModel: string): ReadonlyArray<string> {
    return defaultModel === '' || models.includes(defaultModel) ? models : [defaultModel, ...models];
  }

  private describe(error: unknown): string {
    if (error instanceof Error && error.name === 'TimeoutError') {
      return 'The service did not answer in time. Check the address and your connection.';
    }
    if (error instanceof TypeError) {
      return 'Orbit could not reach the service. Check the address, and that it is running.';
    }
    return redactSecrets(error instanceof Error ? error.message : 'The test failed.');
  }
}
