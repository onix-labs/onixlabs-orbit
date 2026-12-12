import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AiPreset } from '@shared/ai/ai-preset';

import type { ModelUsage } from '../providers/model-usage';

/**
 * What one model call used, to add to the day's totals.
 */
export interface UsageRecord {
  readonly provider: AiPreset;
  readonly model: string;
  readonly agent: OrbitPartName;
  readonly usage: ModelUsage;
  /** Whether the agent was doing work by itself, which counts against the background budget. */
  readonly isBackground: boolean;
}
