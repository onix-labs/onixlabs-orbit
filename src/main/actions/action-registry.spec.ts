import { ActionEffect } from '@shared/actions/action-effect';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { z } from 'zod';
import { beforeEach, describe, expect, it } from 'vitest';

import { ActionRegistry } from './action-registry';
import type { RegisteredAction } from './registered-action';

interface CreateTodoInput {
  readonly title: string;
}

describe('ActionRegistry', (): void => {
  let registry: ActionRegistry;
  const created: Array<string> = [];

  beforeEach((): void => {
    registry = new ActionRegistry();
    registry.register<CreateTodoInput, string>({
      name: 'todos.create-todo',
      part: OrbitPartName.Todos,
      title: 'Create to-do',
      description: 'Adds a to-do to a list.',
      effect: ActionEffect.Change,
      input: z.strictObject({ title: z.string().min(1) }),
      run: async (input: CreateTodoInput): Promise<string> => {
        created.push(input.title);
        return Promise.resolve('todo-1');
      },
    });
  });

  it('lists actions with the JSON Schema of their input', (): void => {
    expect(registry.list(OrbitPartName.Todos)[0]?.inputSchema).toMatchObject({
      type: 'object',
      properties: { title: { type: 'string' } },
    });
  });

  it('checks the input before running', async (): Promise<void> => {
    const action: RegisteredAction | undefined = registry.get('todos.create-todo');
    await expect(action?.invoke({ title: '' })).rejects.toThrow();
    await expect(action?.invoke({ title: 'Buy milk' })).resolves.toBe('todo-1');
    expect(created).toContain('Buy milk');
  });

  it('refuses a name outside its part', (): void => {
    expect((): void => {
      registry.register({
        name: 'mail.create-todo',
        part: OrbitPartName.Todos,
        title: 'Wrong',
        description: 'Wrong.',
        effect: ActionEffect.Change,
        input: z.object({}),
        run: async (): Promise<undefined> => Promise.resolve(undefined),
      });
    }).toThrow();
  });
});
