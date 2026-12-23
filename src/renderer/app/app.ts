import { CdkPortalOutlet } from '@angular/cdk/portal';
import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, Inject, type Signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  type Event as RouterEvent,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { Badge } from '@pebble/components/badge/badge';
import { Icon } from '@pebble/components/icon/icon';
import { ToastHost } from '@pebble/components/toast-host/toast-host';
import { Intent } from '@pebble/core/intent';
import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import { filter, map, type Observable } from 'rxjs';

import { AppPath } from './app-path';
import { SettingsState } from './core/settings/settings-state';
import { DockStrip } from './features/dock/components/dock-strip/dock-strip';
import { ApprovalTray } from './features/ai/components/approval-tray/approval-tray';
import { MediaWidget } from './shell/media-widget/media-widget';
import { AssistantPanel } from './features/ai/components/assistant-panel/assistant-panel';
import { AssistantPanelRequests } from './shared/parts/assistant-panel-requests';
import { AssistantPanelLayout } from './shell/assistant-panel-layout';
import type { OrbitPart } from './shell/orbit-part';
import { orbitParts } from './shell/orbit-parts';
import { SidebarMenu } from './shell/sidebar-menu/sidebar-menu';
import { isBarePath } from './shell/is-bare-path';
import { partOfUrl } from './shell/part-of-url';
import { MenuCommandRouter } from './shell/menu-command-router';
import { MailOpenRouter } from './shell/mail-open-router';
import { TitleStripSlot } from './shell/title-strip-slot';
import { UnreadMailCount } from './shell/unread-mail-count';
import { WaitingReminderCount } from './shell/waiting-reminder-count';

/**
 * The window's shell: a title strip the window is dragged by, a side strip of Orbit's parts, the
 * part being shown, and beside it, when open, the assistant's panel.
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
    MediaWidget,
    AssistantPanel,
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
  protected readonly calendarPath: AppPath = AppPath.Calendar;
  /** Reminders shown or missed and not yet dismissed or snoozed. */
  protected readonly waitingReminders: Signal<number>;
  protected readonly isSideStripShown: Signal<boolean>;
  /** Settings, and the setup wizard, take the whole window: no sidebar or assistant beside it, and an × to close it. */
  protected readonly isSettingsShown: Signal<boolean>;
  /** The assistant beside the part; not over the assistant's own page, nor in pop-ups. */
  protected readonly isAssistantPanelShown: Signal<boolean>;
  /** The part showing, whose agent the assistant's panel opens on. */
  protected readonly shownPart: Signal<OrbitPartName | undefined>;

  public constructor(
    protected readonly titleStrip: TitleStripSlot,
    protected readonly assistantPanel: AssistantPanelLayout,
    private readonly settings: SettingsState,
    router: Router,
    requests: AssistantPanelRequests,
    unread: UnreadMailCount,
    waiting: WaitingReminderCount,
    menuCommands: MenuCommandRouter,
    mailOpens: MailOpenRouter,
    @Inject(DOCUMENT) document: Document,
  ) {
    this.isBare = isBarePath(document.location.pathname);
    this.unreadMail = unread.count;
    this.waitingReminders = waiting.count;
    this.isSideStripShown = computed<boolean>((): boolean => settings.settings().isSideStripShown);
    // The parts the user hid in Settings › Appearance stay out of the side strip.
    this.parts = computed<ReadonlyArray<OrbitPart>>((): ReadonlyArray<OrbitPart> => {
      const hidden: ReadonlyArray<string> = settings.settings().hiddenParts;
      return orbitParts.filter((part: OrbitPart): boolean => !hidden.includes(part.path));
    });
    const urls: Observable<string> = router.events.pipe(
      filter((event: RouterEvent): event is NavigationEnd => event instanceof NavigationEnd),
      map((event: NavigationEnd): string => event.urlAfterRedirects),
    );
    const url: Signal<string> = toSignal<string, string>(urls, { initialValue: router.url });
    this.shownPart = computed<OrbitPartName | undefined>((): OrbitPartName | undefined => partOfUrl(url()));
    this.isSettingsShown = computed<boolean>((): boolean => {
      const path: string = url().split(/[?#]/)[0] ?? '';
      // Before the first page is in, a window about to open on the wizard has no address yet.
      const isStartingSetup: boolean = path === '/' && !settings.settings().isSetupDone;
      return isStartingSetup || path === `/${AppPath.Settings}` || path === `/${AppPath.Setup}`;
    });
    this.isAssistantPanelShown = computed<boolean>(
      (): boolean =>
        !this.isBare &&
        !this.isSettingsShown() &&
        assistantPanel.isShown() &&
        !url().startsWith(`/${AppPath.Assistant}`),
    );
    // A part's Ask opens the panel beside it, which then takes the request.
    effect((): void => {
      if (requests.asks() > 0) {
        untracked((): void => {
          void assistantPanel.open();
        });
      }
    });
    if (!this.isBare) {
      void unread.start();
      void waiting.start();
      menuCommands.start();
      mailOpens.start();
    }
  }

  protected async resizeAssistantPanel(width: number): Promise<void> {
    await this.assistantPanel.resize(width);
  }

  protected async closeAssistantPanel(): Promise<void> {
    await this.assistantPanel.close();
  }

  protected async toggleSideStrip(): Promise<void> {
    await this.settings.update({ isSideStripShown: !this.isSideStripShown() });
  }
}
