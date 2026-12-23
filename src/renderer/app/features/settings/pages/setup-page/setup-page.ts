import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  type OnInit,
  PendingTasks,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Router } from '@angular/router';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Card } from '@pebble/components/card/card';
import { Icon } from '@pebble/components/icon/icon';
import { SegmentedControl } from '@pebble/components/segmented-control/segmented-control';
import type { SegmentedOption } from '@pebble/components/segmented-control/segmented-option';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import type { SignInSettings } from '@shared/accounts/sign-in-settings';
import type { BrowserPreferences } from '@shared/browser/browser-preferences';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { ColorScheme } from '@shared/models/color-scheme';
import { isColorScheme } from '@shared/models/is-color-scheme';

import { AppPath } from '../../../../app-path';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { SettingsState } from '../../../../core/settings/settings-state';
import { AddAccount } from '../../components/add-account/add-account';
import { DefaultBrowser } from '../../components/default-browser/default-browser';
import { OtherBrowserImport } from '../../components/other-browser-import/other-browser-import';
import { AccountSignIn } from '../../services/account-sign-in';
import { colorSchemeOptions } from '../settings-page/color-scheme-options';
import type { PartDescription } from './part-description';
import { partDescriptions } from './part-descriptions';
import { SetupStep } from './setup-step';
import { setupSteps } from './setup-steps';

/**
 * The setup wizard Orbit opens on the first time: how it looks, moving from another browser, mail
 * and calendar accounts, and where everything is. Each step holds the same controls as Settings, and
 * nothing happens unless its button is pressed. Finishing or skipping it, at any step, keeps it from
 * opening by itself again; Settings › General opens it on request.
 */
@Component({
  selector: 'app-setup-page',
  imports: [AddAccount, Button, Card, DefaultBrowser, Icon, OtherBrowserImport, SegmentedControl],
  providers: [AccountSignIn],
  templateUrl: './setup-page.html',
  styleUrl: './setup-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SetupPage implements OnInit {
  protected readonly steps: typeof SetupStep = SetupStep;
  protected readonly step: Signal<SetupStep>;
  protected readonly progress: Signal<string>;
  protected readonly isFirst: Signal<boolean>;
  protected readonly isLast: Signal<boolean>;
  protected readonly colorScheme: Signal<ColorScheme>;
  protected readonly colorSchemeOptions: ReadonlyArray<SegmentedOption> = colorSchemeOptions;
  protected readonly parts: ReadonlyArray<PartDescription> = partDescriptions;
  /** The user's own accounts: not the pretend inbox. */
  protected readonly accounts: Signal<ReadonlyArray<ConnectedAccount>>;
  /**
   * The accounts not offered here: the pretend inbox, and any whose sign-in needs a registration of
   * the user's own first, which would only fail on someone new.
   */
  protected readonly hiddenProviders: Signal<ReadonlyArray<AccountProvider>>;
  protected readonly needsGoogleSetup: Signal<boolean>;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  private readonly index: WritableSignal<number> = signal<number>(0);
  private readonly connected: WritableSignal<ReadonlyArray<ConnectedAccount>> = signal<ReadonlyArray<ConnectedAccount>>(
    [],
  );
  private readonly signInSettings: WritableSignal<SignInSettings | undefined> = signal<SignInSettings | undefined>(
    undefined,
  );

  public constructor(
    private readonly settings: SettingsState,
    private readonly bridge: OrbitBridge,
    private readonly router: Router,
    private readonly destroyRef: DestroyRef,
    private readonly pendingTasks: PendingTasks,
  ) {
    this.step = computed<SetupStep>((): SetupStep => setupSteps[this.index()] ?? SetupStep.Welcome);
    this.progress = computed<string>((): string => `Step ${String(this.index() + 1)} of ${String(setupSteps.length)}`);
    this.isFirst = computed<boolean>((): boolean => this.index() === 0);
    this.isLast = computed<boolean>((): boolean => this.index() === setupSteps.length - 1);
    this.colorScheme = settings.colorScheme;
    this.accounts = computed<ReadonlyArray<ConnectedAccount>>((): ReadonlyArray<ConnectedAccount> =>
      this.connected().filter((account: ConnectedAccount): boolean => account.provider !== AccountProvider.Pretend),
    );
    this.needsGoogleSetup = computed<boolean>((): boolean => {
      const setup: SignInSettings | undefined = this.signInSettings();
      return setup === undefined || setup.googleClientId === '' || !setup.hasGoogleClientSecret;
    });
    this.hiddenProviders = computed<ReadonlyArray<AccountProvider>>((): ReadonlyArray<AccountProvider> => {
      const setup: SignInSettings | undefined = this.signInSettings();
      const canUseMicrosoft: boolean =
        setup !== undefined && (setup.hasBuiltInMicrosoftClientId || setup.microsoftClientId !== '');
      return [
        AccountProvider.Pretend,
        ...(this.needsGoogleSetup() ? [AccountProvider.Google] : []),
        ...(canUseMicrosoft ? [] : [AccountProvider.Microsoft]),
      ];
    });
  }

  public ngOnInit(): void {
    const unsubscribe: Unsubscribe = this.bridge.accounts.onChanged(
      (accounts: ReadonlyArray<ConnectedAccount>): void => {
        this.connected.set(accounts);
      },
    );
    this.destroyRef.onDestroy(unsubscribe);
    this.pendingTasks.run(async (): Promise<void> => this.load());
  }

  protected async chooseColorScheme(value: string): Promise<void> {
    if (isColorScheme(value)) {
      await this.settings.update({ colorScheme: value });
    }
  }

  protected back(): void {
    this.index.update((index: number): number => Math.max(0, index - 1));
  }

  protected async next(): Promise<void> {
    const left: SetupStep = this.step();
    this.index.update((index: number): number => Math.min(setupSteps.length - 1, index + 1));
    if (left === SetupStep.Browser) {
      await this.markImportOffered();
    }
  }

  protected async finish(): Promise<void> {
    await this.leaveFor([AppPath.Browser]);
  }

  protected async setUpAssistant(): Promise<void> {
    await this.leaveFor([AppPath.Assistant]);
  }

  private async leaveFor(path: ReadonlyArray<string>): Promise<void> {
    await this.settings.update({ isSetupDone: true });
    await this.router.navigate(['/', ...path]);
  }

  // The new tab page makes the same offer once; someone who has just had it here isn't asked again.
  private async markImportOffered(): Promise<void> {
    const preferences: BrowserPreferences = await this.bridge.browser.getPreferences();
    if (!preferences.importOffered) {
      await this.bridge.browser.updatePreferences({ ...preferences, importOffered: true });
    }
  }

  private async load(): Promise<void> {
    this.connected.set(await this.bridge.accounts.list());
    this.signInSettings.set(await this.bridge.accounts.getSignInSettings());
  }
}
