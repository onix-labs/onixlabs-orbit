import { ChangeDetectionStrategy, Component, input, type InputSignal } from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import { Notice } from '@pebble/components/notice/notice';
import { Intent } from '@pebble/core/intent';
import { AccountProvider } from '@shared/accounts/account-provider';

import { AccountSignIn } from '../../services/account-sign-in';
import { providerNames } from '../accounts-settings/provider-names';

/**
 * The buttons that connect an account of each kind, and how the sign-in under way is going. Used by
 * Settings › Accounts and the setup wizard, which provide its {@link AccountSignIn}.
 */
@Component({
  selector: 'app-add-account',
  imports: [Button, Icon, Notice],
  templateUrl: './add-account.html',
  styleUrl: './add-account.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddAccount {
  /** Kinds of account to leave out. */
  public readonly hidden: InputSignal<ReadonlyArray<AccountProvider>> = input<ReadonlyArray<AccountProvider>>([]);

  protected readonly providers: typeof AccountProvider = AccountProvider;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly info: Intent = Intent.Info;
  protected readonly danger: Intent = Intent.Danger;

  public constructor(protected readonly signIn: AccountSignIn) {}

  protected signingInText(provider: AccountProvider): string {
    return provider === AccountProvider.Pretend
      ? 'Adding the pretend inbox…'
      : `Orbit opened ${providerNames.get(provider) ?? provider}’s sign-in page in your web browser, where your password manager and passkeys work. Come back here once you have signed in.`;
  }
}
