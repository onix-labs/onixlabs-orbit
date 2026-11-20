import { describe, expect, it } from 'vitest';

import { ActionEffect } from './action-effect';
import { alwaysNeedsApproval } from './always-needs-approval';

describe('alwaysNeedsApproval', (): void => {
  it.each([ActionEffect.Send, ActionEffect.Delete, ActionEffect.Book, ActionEffect.Pay, ActionEffect.Share])(
    'always asks before an action that does %s',
    (effect: ActionEffect): void => {
      expect(alwaysNeedsApproval(effect)).toBe(true);
    },
  );

  it.each([ActionEffect.Read, ActionEffect.Change])('leaves %s to the user rules', (effect: ActionEffect): void => {
    expect(alwaysNeedsApproval(effect)).toBe(false);
  });
});
