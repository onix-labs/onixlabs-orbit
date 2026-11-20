import type { StoredConnection } from '../../connections/stored-connection';
import type { ModelProvider } from '../model-provider';
import { ModelProviderFactory } from '../model-provider-factory';
import { EchoModelProvider } from './echo-model-provider';

/**
 * {@link ModelProviderFactory} that gives every connection the {@link EchoModelProvider}.
 */
export class EchoModelProviderFactory extends ModelProviderFactory {
  public create(_connection: StoredConnection, _apiKey: string | undefined): ModelProvider {
    return new EchoModelProvider();
  }
}
