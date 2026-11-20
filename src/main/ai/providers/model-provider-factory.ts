import type { StoredConnection } from '../connections/stored-connection';
import type { ModelProvider } from './model-provider';

/**
 * Turns a connection and its key into a provider. Tests replace it with scripted providers.
 */
export abstract class ModelProviderFactory {
  public abstract create(connection: StoredConnection, apiKey: string | undefined): ModelProvider;
}
