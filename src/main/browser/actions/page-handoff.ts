import { z, type ZodType } from 'zod';

import type { ActionRegistry } from '../../actions/action-registry';
import type { RegisteredAction } from '../../actions/registered-action';
import { BrowserActionError } from './browser-action-error';
import type { KeptItem } from './kept-item';

const keptItemSchema: ZodType<KeptItem> = z.object({ title: z.string() });

/**
 * Keeps a page in notes or to-dos when the user asks from the browser's menu, through those parts'
 * actions: the browser never imports them. The page's title and address are all that is sent;
 * the page's text stays where it is.
 */
export class PageHandoff {
  public constructor(private readonly actions: ActionRegistry) {}

  public async toNotes(title: string, url: string): Promise<string> {
    const name: string = this.titleOf(title, url);
    return this.run('notes.create-note', {
      title: name,
      body: `[${name.replace(/[[\]]/g, '')}](<${url}>)\n`,
      tags: ['web'],
    });
  }

  public async toTodo(title: string, url: string): Promise<string> {
    return this.run('todos.create-todo', { todo: { title: this.titleOf(title, url), notes: url, tags: ['web'] } });
  }

  private async run(name: string, input: unknown): Promise<string> {
    const action: RegisteredAction | undefined = this.actions.get(name);
    if (action === undefined) {
      throw new BrowserActionError(`${name} is not available.`);
    }
    return keptItemSchema.parse(await action.invoke(input)).title;
  }

  private titleOf(title: string, url: string): string {
    const trimmed: string = title.replace(/\s+/g, ' ').trim();
    return (trimmed === '' ? url : trimmed).slice(0, 200);
  }
}
