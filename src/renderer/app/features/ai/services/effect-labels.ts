import { ActionEffect } from '@shared/actions/action-effect';

/**
 * What each action effect means, in a word.
 */
export const effectLabels: ReadonlyMap<ActionEffect, string> = new Map<ActionEffect, string>([
  [ActionEffect.Read, 'Reads'],
  [ActionEffect.Change, 'Changes'],
  [ActionEffect.Send, 'Sends'],
  [ActionEffect.Delete, 'Deletes'],
  [ActionEffect.Book, 'Books'],
  [ActionEffect.Pay, 'Pays'],
  [ActionEffect.Share, 'Shares'],
]);
