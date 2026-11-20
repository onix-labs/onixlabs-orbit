import { AccountCapability } from '@shared/accounts/account-capability';
import { AccountProvider } from '@shared/accounts/account-provider';

/**
 * What Orbit uses each provider's accounts for.
 */
export const providerCapabilities: ReadonlyMap<AccountProvider, ReadonlyArray<AccountCapability>> = new Map<
  AccountProvider,
  ReadonlyArray<AccountCapability>
>([
  [AccountProvider.Microsoft, [AccountCapability.Mail, AccountCapability.Calendar, AccountCapability.Tasks]],
  [AccountProvider.Google, [AccountCapability.Mail, AccountCapability.Calendar]],
  [AccountProvider.Pretend, [AccountCapability.Mail]],
]);
