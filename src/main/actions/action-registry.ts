import type { ActionSummary } from '@shared/actions/action-summary';
import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import { z } from 'zod';

import type { ActionDefinition } from './action-definition';
import type { RegisteredAction } from './registered-action';

const actionName: RegExp = /^(browser|mail|calendar|todos|notes)\.[a-z]+(-[a-z]+)*$/;

/**
 * Every part's actions, in one place, so any agent can use any part's tools. Parts register their
 * actions when they start; the AI engine lists and invokes them.
 */
export class ActionRegistry {
  private readonly actions: Map<string, RegisteredAction> = new Map<string, RegisteredAction>();

  public register<TInput, TOutput>(definition: ActionDefinition<TInput, TOutput>): void {
    if (!actionName.test(definition.name) || !definition.name.startsWith(`${definition.part}.`)) {
      throw new Error(`${definition.name} is not a valid action name for ${definition.part}.`);
    }
    if (this.actions.has(definition.name)) {
      throw new Error(`${definition.name} is already registered.`);
    }
    const inputSchema: Readonly<Record<string, unknown>> = z.toJSONSchema(definition.input, { io: 'input' });
    this.actions.set(definition.name, {
      summary: {
        name: definition.name,
        part: definition.part,
        title: definition.title,
        description: definition.description,
        effect: definition.effect,
        inputSchema,
      },
      invoke: async (input: unknown): Promise<unknown> => definition.run(definition.input.parse(input)),
    });
  }

  public get(name: string): RegisteredAction | undefined {
    return this.actions.get(name);
  }

  public list(part?: OrbitPartName): ReadonlyArray<ActionSummary> {
    return [...this.actions.values()]
      .map((action: RegisteredAction): ActionSummary => action.summary)
      .filter((summary: ActionSummary): boolean => part === undefined || summary.part === part);
  }
}
