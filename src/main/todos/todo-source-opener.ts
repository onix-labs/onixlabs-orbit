import type { TodoSource } from '@shared/todos/todo-source';
import { TodoSourceKind } from '@shared/todos/todo-source-kind';
import { todoSourceSchema } from '@shared/todos/todo-source-schema';
import type { ZodSafeParseResult } from 'zod';

import type { ActionRegistry } from '../actions/action-registry';
import type { RegisteredAction } from '../actions/registered-action';
import type { AppLogger } from '../logging/app-logger';

/**
 * Opens what a to-do was made from, on the user's click: an email in Mail (`mail.show-message`,
 * which finds it even after it has moved) or a web page in a browser tab (`browser.open-tab`).
 * The link is checked again before use, so one changed outside Orbit to anything but an email or
 * an `http`/`https` address opens nothing.
 */
export class TodoSourceOpener {
  public constructor(
    private readonly actions: ActionRegistry,
    private readonly logger: AppLogger,
  ) {}

  /**
   * @param source The to-do's source, as stored.
   * @returns Returns whether it was opened.
   */
  public async open(source: unknown): Promise<boolean> {
    const checked: ZodSafeParseResult<TodoSource> = todoSourceSchema.safeParse(source);
    if (!checked.success) {
      this.logger.warn('todos', 'Refused to open a to-do’s source that is not an email or a web page.');
      return false;
    }
    const link: TodoSource = checked.data;
    try {
      if (link.kind === TodoSourceKind.Web) {
        const openTab: RegisteredAction | undefined = this.actions.get('browser.open-tab');
        await openTab?.invoke({ url: link.url });
        return openTab !== undefined;
      }
      const answer: unknown = await this.actions.get('mail.show-message')?.invoke({
        accountId: link.accountId,
        messageId: link.messageId,
        subject: link.subject,
        from: link.from,
        receivedAt: link.receivedAt,
      });
      return typeof answer === 'object' && answer !== null && 'isShown' in answer && answer.isShown === true;
    } catch (error: unknown) {
      this.logger.warn('todos', 'Could not open a to-do’s source.', error);
      return false;
    }
  }
}
