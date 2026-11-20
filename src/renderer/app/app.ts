import { CdkPortalOutlet } from '@angular/cdk/portal';
import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject, type Signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Badge } from '@pebble/components/badge/badge';
import { Icon } from '@pebble/components/icon/icon';
import { ToastHost } from '@pebble/components/toast-host/toast-host';
import { Intent } from '@pebble/core/intent';

import { AppPath } from './app-path';
import { DownloadsButton } from './features/downloads/components/downloads-button/downloads-button';
import { DockStrip } from './features/dock/components/dock-strip/dock-strip';
import { ApprovalTray } from './features/ai/components/approval-tray/approval-tray';
import type { OrbitPart } from './shell/orbit-part';
import { orbitParts } from './shell/orbit-parts';
import { isBarePath } from './shell/is-bare-path';
import { MenuCommandRouter } from './shell/menu-command-router';
import { TitleStripSlot } from './shell/title-strip-slot';
import { UnreadMailCount } from './shell/unread-mail-count';

/**
 * The window's shell: a title strip the window is dragged by, a side strip of Orbit's parts, and
 * the part being shown.
 */
@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    Icon,
    ToastHost,
    CdkPortalOutlet,
    DownloadsButton,
    DockStrip,
    ApprovalTray,
    Badge,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.app--bare]': 'isBare',
  },
})
export class App {
  protected readonly parts: ReadonlyArray<OrbitPart> = orbitParts;
  protected readonly settingsPath: AppPath = AppPath.Settings;
  /** Pop-ups and sign-in windows show only their page: no strips. */
  protected readonly isBare: boolean;
  protected readonly mailPath: AppPath = AppPath.Mail;
  protected readonly badgeIntent: Intent = Intent.Primary;
  protected readonly unreadMail: Signal<number>;

  public constructor(
    protected readonly titleStrip: TitleStripSlot,
    unread: UnreadMailCount,
    menuCommands: MenuCommandRouter,
    @Inject(DOCUMENT) document: Document,
  ) {
    this.isBare = isBarePath(document.location.pathname);
    this.unreadMail = unread.count;
    if (!this.isBare) {
      void unread.start();
      menuCommands.start();
    }
  }
}
