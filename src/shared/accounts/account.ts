import type { AccountCapability } from './account-capability';
import type { AccountId } from './account-id';
import type { AccountProvider } from './account-provider';

/**
 * An account the user connected. Its tokens or password never leave the main process.
 */
export interface Account {
  readonly id: AccountId;
  readonly provider: AccountProvider;
  readonly email: string;
  readonly displayName: string;
  readonly capabilities: ReadonlyArray<AccountCapability>;
}
