import { ActionEffect } from '@shared/actions/action-effect';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { ActionRegistry } from '../../actions/action-registry';
import { BrowserActionError } from './browser-action-error';
import { PageHandoff } from './page-handoff';

describe('PageHandoff', (): void => {
  function registryWith(received: Array<unknown>): ActionRegistry {
    const registry: ActionRegistry = new ActionRegistry();
    for (const [name, part] of [
      ['notes.create-note', OrbitPartName.Notes],
      ['todos.create-todo', OrbitPartName.Todos],
    ] as const) {
      registry.register<unknown, unknown>({
        name,
        part,
        title: name,
        description: name,
        effect: ActionEffect.Change,
        input: z.unknown(),
        run: async (input: unknown): Promise<unknown> => {
          received.push(input);
          return Promise.resolve({ id: '1', title: 'Kept' });
        },
      });
    }
    return registry;
  }

  it('sends the page’s title and address to notes and to-dos through their actions', async (): Promise<void> => {
    const received: Array<unknown> = [];
    const handoff: PageHandoff = new PageHandoff(registryWith(received));
    await expect(handoff.toNotes('  Orbit [docs] ', 'https://example.com/a b')).resolves.toBe('Kept');
    await expect(handoff.toTodo('', 'https://example.com/')).resolves.toBe('Kept');
    expect(received).toEqual([
      { title: 'Orbit [docs]', body: '[Orbit docs](<https://example.com/a b>)\n', tags: ['web'] },
      { todo: { title: 'https://example.com/', notes: 'https://example.com/', tags: ['web'] } },
    ]);
  });

  it('says so when the part is not there', async (): Promise<void> => {
    await expect(new PageHandoff(new ActionRegistry()).toNotes('A', 'https://a.example/')).rejects.toBeInstanceOf(
      BrowserActionError,
    );
  });
});
