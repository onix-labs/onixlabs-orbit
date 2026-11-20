import type { OrbitPartName } from '../actions/orbit-part-name';
import type { AiPreset } from './ai-preset';

/**
 * Tokens one agent used with one model on one day. `cost` is in US dollars: reported by the
 * provider, or estimated from a price table when `costIsEstimate`; `undefined` when unknown.
 */
export interface UsageRow {
  readonly day: string;
  readonly provider: AiPreset;
  readonly model: string;
  readonly agent: OrbitPartName;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly cost: number | undefined;
  readonly costIsEstimate: boolean;
}
