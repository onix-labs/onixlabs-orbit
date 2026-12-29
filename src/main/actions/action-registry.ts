import type { ActionSummary } from '@shared/actions/action-summary';
import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import * as z from 'zod';

import type { ActionDefinition } from './action-definition';
import type { RegisteredAction } from './registered-action';

const actionName: RegExp = /^(browser|mail|calendar|todos|notes)\.[a-z]+(-[a-z]+)*$/;

/**
 * Every part's actions, in one place, so any agent can use any part's tools. Parts register their
 * actions when they start; the AI engine lists and invokes them.
 *
 * A part may also register an internal action: one Orbit itself runs for the user (reading the page
 * a private window attached to a question), never listed, never offered to an agent as a tool, and
 * never found by {@link get}, so no agent can call it whatever it guesses.
 */
export class ActionRegistry {
  private readonly actions: Map<string, RegisteredAction> = new Map<string, RegisteredAction>();
  private readonly internalActions: Map<string, RegisteredAction> = new Map<string, RegisteredAction>();

  public register<TInput, TOutput>(definition: ActionDefinition<TInput, TOutput>): void {
    this.add(this.actions, definition);
  }

  /**
   * Registers an action only Orbit runs, on the user's behalf; agents never see or call it.
   * @param definition The action.
   */
  public registerInternal<TInput, TOutput>(definition: ActionDefinition<TInput, TOutput>): void {
    this.add(this.internalActions, definition);
  }

  public get(name: string): RegisteredAction | undefined {
    return this.actions.get(name);
  }

  /**
   * An internal action, for Orbit's own use.
   * @param name Its name.
   * @returns Returns the action, if one is registered by that name.
   */
  public internal(name: string): RegisteredAction | undefined {
    return this.internalActions.get(name);
  }

  public list(part?: OrbitPartName): ReadonlyArray<ActionSummary> {
    return [...this.actions.values()]
      .map((action: RegisteredAction): ActionSummary => action.summary)
      .filter((summary: ActionSummary): boolean => part === undefined || summary.part === part);
  }

  private add<TInput, TOutput>(
    into: Map<string, RegisteredAction>,
    definition: ActionDefinition<TInput, TOutput>,
  ): void {
    if (!actionName.test(definition.name) || !definition.name.startsWith(`${definition.part}.`)) {
      throw new Error(`${definition.name} is not a valid action name for ${definition.part}.`);
    }
    if (this.actions.has(definition.name) || this.internalActions.has(definition.name)) {
      throw new Error(`${definition.name} is already registered.`);
    }
    const inputSchema: Readonly<Record<string, unknown>> = z.toJSONSchema(definition.input, { io: 'input' });
    into.set(definition.name, {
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
}
