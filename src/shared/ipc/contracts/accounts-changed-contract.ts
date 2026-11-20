import type { ConnectedAccount } from '../../accounts/connected-account';
import { connectedAccountsSchema } from '../../accounts/connected-accounts-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells every window the connected accounts changed (added, removed, or needing sign-in).
 */
export const accountsChangedContract: EventContract<ReadonlyArray<ConnectedAccount>> = {
  channel: IpcChannel.AccountsChanged,
  payload: connectedAccountsSchema,
};
