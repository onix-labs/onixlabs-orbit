import type { ActionEffect } from '@shared/actions/action-effect';
import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { ZodType } from 'zod';

/**
 * One action a part offers to every agent, such as `calendar.add-event` or `browser.open-tab`.
 * The name is `<part>.<verb-noun>` in kebab-case. The description is written for an AI model:
 * what the action does, when to use it, and what it answers with. The answer must be plain data
 * that survives `JSON.stringify`.
 */
export interface ActionDefinition<TInput, TOutput> {
  readonly name: string;
  readonly part: OrbitPartName;
  readonly title: string;
  readonly description: string;
  readonly effect: ActionEffect;
  readonly input: ZodType<TInput>;
  run(input: TInput): Promise<TOutput>;
}
