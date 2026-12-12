import type { AiConnectionId } from '@shared/ai/ai-connection-id';
import type { AiPreset } from '@shared/ai/ai-preset';
import type { AiProviderKind } from '@shared/ai/ai-provider-kind';

import type { ModelInfo } from '../providers/model-info';

/**
 * A connection as the database keeps it: everything but the key.
 */
export interface StoredConnection {
  readonly id: AiConnectionId;
  readonly preset: AiPreset;
  readonly kind: AiProviderKind;
  readonly label: string;
  readonly baseUrl: string;
  readonly models: ReadonlyArray<string>;
  readonly defaultModel: string;
  /** The limits the service reported for its models when the connection was last tested. */
  readonly modelLimits: ReadonlyArray<ModelInfo>;
}
