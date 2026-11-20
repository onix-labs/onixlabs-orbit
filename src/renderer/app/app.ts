import { ChangeDetectionStrategy, Component, type Signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Badge } from '@pebble/components/badge/badge';
import { Icon } from '@pebble/components/icon/icon';
import { ToastHost } from '@pebble/components/toast-host/toast-host';
import { Intent } from '@pebble/core/intent';

import { AppPath } from './app-path';
import type { OrbitPart } from './shell/orbit-part';
import { orbitParts } from './shell/orbit-parts';
import { UnreadMailCount } from './shell/unread-mail-count';

/**
 * The window's shell: a title strip the window is dragged by, a side strip of Orbit's parts, and
 * the part being shown.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, ToastHost, Badge],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly parts: ReadonlyArray<OrbitPart> = orbitParts;
  protected readonly settingsPath: AppPath = AppPath.Settings;
  protected readonly mailPath: AppPath = AppPath.Mail;
  protected readonly badgeIntent: Intent = Intent.Primary;
  protected readonly unreadMail: Signal<number>;

  public constructor(unread: UnreadMailCount) {
    this.unreadMail = unread.count;
    void unread.start();
  }
}
