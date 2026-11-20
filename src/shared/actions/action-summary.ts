import type { ActionEffect } from './action-effect';
import type { OrbitPartName } from './orbit-part-name';

/**
 * An action as a window or an AI model sees it: what it is called, what it does, and the JSON
 * Schema of its input.
 */
export interface ActionSummary {
  readonly name: string;
  readonly part: OrbitPartName;
  readonly title: string;
  readonly description: string;
  readonly effect: ActionEffect;
  readonly inputSchema: Readonly<Record<string, unknown>>;
}
