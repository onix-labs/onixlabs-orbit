import { describe, expect, it } from 'vitest';

import { AccountsSlot } from '../app/accounts-slot';
import { TodoAccounts } from './todo-accounts';

describe('TodoAccounts', (): void => {
  it('answers nothing, rather than failing, before mail provides the directory', (): void => {
    expect(new TodoAccounts(new AccountsSlot()).directory()).toBeUndefined();
  });
});
