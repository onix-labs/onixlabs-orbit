import { ChangeDetectionStrategy, Component, type OnInit, signal, type WritableSignal } from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { Icon } from '@pebble/components/icon/icon';
import type { DefaultBrowserState } from '@shared/browser/default-browser-state';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

/**
 * Whether Orbit is the computer's web browser, with the button that makes it so. macOS asks the user
 * to confirm, so the state is read again when the window comes back to the front.
 */
@Component({
  selector: 'app-default-browser',
  imports: [Button, Icon],
  templateUrl: './default-browser.html',
  styleUrl: './default-browser.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:focus)': 'refresh()' },
})
export class DefaultBrowser implements OnInit {
  protected readonly state: WritableSignal<DefaultBrowserState | undefined> = signal<DefaultBrowserState | undefined>(
    undefined,
  );

  public constructor(private readonly bridge: OrbitBridge) {}

  public ngOnInit(): void {
    void this.refresh();
  }

  protected async refresh(): Promise<void> {
    this.state.set(await this.bridge.browser.getDefaultBrowser());
  }

  protected async makeDefault(): Promise<void> {
    this.state.set(await this.bridge.browser.makeDefaultBrowser());
  }
}
