import { CdkPortalOutlet } from '@angular/cdk/portal';
import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, Inject, type Signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Badge } from '@pebble/components/badge/badge';
import { Icon } from '@pebble/components/icon/icon';
import { ToastHost } from '@pebble/components/toast-host/toast-host';
import { Intent } from '@pebble/core/intent';

import { AppPath } from './app-path';
import { SettingsState } from './core/settings/settings-state';
import { DockStrip } from './features/dock/components/dock-strip/dock-strip';
import { ApprovalTray } from './features/ai/components/approval-tray/approval-tray';
import type { OrbitPart } from './shell/orbit-part';
import { orbitParts } from './shell/orbit-parts';
import { SidebarMenu } from './shell/sidebar-menu/sidebar-menu';
import { isBarePath } from './shell/is-bare-path';
import { MenuCommandRouter } from './shell/menu-command-router';
import { MailOpenRouter } from './shell/mail-open-router';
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
    DockStrip,
    ApprovalTray,
    SidebarMenu,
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
  protected readonly parts: Signal<ReadonlyArray<OrbitPart>>;
  /** Pop-ups and sign-in windows show only their page: no strips. */
  protected readonly isBare: boolean;
  protected readonly mailPath: AppPath = AppPath.Mail;
  protected readonly badgeIntent: Intent = Intent.Notification;
  protected readonly unreadMail: Signal<number>;
  protected readonly isSideStripShown: Signal<boolean>;

  public constructor(
    protected readonly titleStrip: TitleStripSlot,
    private readonly settings: SettingsState,
    unread: UnreadMailCount,
    menuCommands: MenuCommandRouter,
    mailOpens: MailOpenRouter,
    @Inject(DOCUMENT) document: Document,
  ) {
    this.isBare = isBarePath(document.location.pathname);
    this.unreadMail = unread.count;
    this.isSideStripShown = computed<boolean>((): boolean => settings.settings().isSideStripShown);
    // The parts the user hid in Settings › Appearance stay out of the side strip.
    this.parts = computed<ReadonlyArray<OrbitPart>>((): ReadonlyArray<OrbitPart> => {
      const hidden: ReadonlyArray<string> = settings.settings().hiddenParts;
      return orbitParts.filter((part: OrbitPart): boolean => !hidden.includes(part.path));
    });
    if (!this.isBare) {
      void unread.start();
      menuCommands.start();
      mailOpens.start();
    }
  }

  protected async toggleSideStrip(): Promise<void> {
    await this.settings.update({ isSideStripShown: !this.isSideStripShown() });
  }
}
