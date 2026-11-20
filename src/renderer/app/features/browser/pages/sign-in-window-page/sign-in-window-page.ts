import {
  ChangeDetectionStrategy,
  Component,
  type OnDestroy,
  type OnInit,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Icon } from '@pebble/components/icon/icon';
import { Spinner } from '@pebble/components/spinner/spinner';
import type { SignInWindowState } from '@shared/browser/sign-in-window-state';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

/**
 * The read-only address strip at the top of a sign-in window. The pilot's sign-in pop-ups had no
 * address at all, so a look-alike page could pass for Google's or Microsoft's; this shows the site's
 * origin, with a padlock only when the connection is encrypted. It can't be edited: the page below
 * it is the page that opened the window.
 */
@Component({
  selector: 'app-sign-in-window-page',
  imports: [Icon, Spinner],
  templateUrl: './sign-in-window-page.html',
  styleUrl: './sign-in-window-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignInWindowPage implements OnInit, OnDestroy {
  protected readonly state: WritableSignal<SignInWindowState | undefined> = signal<SignInWindowState | undefined>(
    undefined,
  );
  private unsubscribe: Unsubscribe | undefined = undefined;

  public constructor(private readonly bridge: OrbitBridge) {}

  public ngOnInit(): void {
    void this.load();
  }

  public ngOnDestroy(): void {
    this.unsubscribe?.();
  }

  private async load(): Promise<void> {
    this.unsubscribe = this.bridge.browser.onSignInWindowStateChanged((state: SignInWindowState): void => {
      this.state.set(state);
    });
    this.state.set(await this.bridge.browser.getSignInWindowState());
  }
}
