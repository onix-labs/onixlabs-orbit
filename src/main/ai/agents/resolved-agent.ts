import type { AiPreset } from '@shared/ai/ai-preset';

import type { ModelProvider } from '../providers/model-provider';
import type { AgentDefinition } from './agent-definition';

/**
 * An agent that is switched on, with its provider and model ready.
 */
export interface ResolvedAgent {
  readonly definition: AgentDefinition;
  readonly provider: ModelProvider;
  readonly preset: AiPreset;
  readonly model: string;
}
