import { ActionEffect } from '@shared/actions/action-effect';
import { ActionPolicy } from '@shared/ai/action-policy';
import { describe, expect, it } from 'vitest';

import { effectiveActionPolicy } from './effective-action-policy';

describe('effectiveActionPolicy', (): void => {
  it('lets reads run and asks before changes by default', (): void => {
    expect(effectiveActionPolicy(ActionEffect.Read, undefined)).toBe(ActionPolicy.Allow);
    expect(effectiveActionPolicy(ActionEffect.Change, undefined)).toBe(ActionPolicy.Ask);
  });

  it.each([ActionEffect.Send, ActionEffect.Delete, ActionEffect.Book, ActionEffect.Pay, ActionEffect.Share])(
    'never allows an action that does %s, even when a rule says so',
    (effect: ActionEffect): void => {
      expect(effectiveActionPolicy(effect, ActionPolicy.Allow)).toBe(ActionPolicy.Ask);
      expect(effectiveActionPolicy(effect, ActionPolicy.Deny)).toBe(ActionPolicy.Deny);
    },
  );
});
