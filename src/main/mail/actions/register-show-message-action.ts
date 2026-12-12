import { ActionEffect } from '@shared/actions/action-effect';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { MessageRef } from '@shared/mail/message-ref';

import type { ActionRegistry } from '../../actions/action-registry';
import type { MessageLocator } from '../cross-part/message-locator';
import type { MailOpener } from '../notifications/mail-opener';
import type { ShowMessageActionInput } from './inputs/show-message-action-input';
import { showMessageActionInputSchema } from './inputs/show-message-action-input-schema';
import type { ShownMessage } from './shown-message';
import { toMessageRef } from './to-message-ref';

/**
 * Registers `mail.show-message`, which brings an Orbit window forward on Mail with a message open:
 * what a to-do's link back to its email runs. A message moved since is found again.
 * @param registry The action registry.
 * @param locator Finds the message, wherever it is now.
 * @param opener Shows it in a window.
 */
export function registerShowMessageAction(registry: ActionRegistry, locator: MessageLocator, opener: MailOpener): void {
  registry.register<ShowMessageActionInput, ShownMessage>({
    name: 'mail.show-message',
    part: OrbitPartName.Mail,
    title: 'Show a message',
    description:
      'Shows a message to the user in Orbit’s Mail. Give its ids, sender’s address, subject and arrival time as listed, so a message moved to another folder since is still found. Answers whether it was shown.',
    effect: ActionEffect.Change,
    input: showMessageActionInputSchema,
    run: async (input: ShowMessageActionInput): Promise<ShownMessage> => {
      const ref: MessageRef = toMessageRef(input.accountId, input.messageId);
      const found: MessageRef | undefined = await locator.locate({
        ...ref,
        subject: input.subject,
        from: input.from,
        receivedAt: input.receivedAt,
      });
      if (found === undefined) {
        return { isShown: false };
      }
      await opener.open(found);
      return { isShown: true };
    },
  });
}
