import { AccountProvider } from '@shared/accounts/account-provider';

/**
 * Who runs each kind of account, as Settings names them.
 */
export const providerNames: ReadonlyMap<AccountProvider, string> = new Map<AccountProvider, string>([
  [AccountProvider.Microsoft, 'Microsoft'],
  [AccountProvider.Google, 'Google'],
  [AccountProvider.ICloud, 'iCloud'],
  [AccountProvider.Imap, 'Mail server'],
  [AccountProvider.CalDav, 'Calendar server'],
  [AccountProvider.Pretend, 'Pretend'],
]);
