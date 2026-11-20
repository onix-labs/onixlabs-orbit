import { CdkPortalOutlet } from '@angular/cdk/portal';
import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Icon } from '@pebble/components/icon/icon';
import { ToastHost } from '@pebble/components/toast-host/toast-host';

import { AppPath } from './app-path';
import { DownloadsButton } from './features/downloads/components/downloads-button/downloads-button';
import { DockStrip } from './features/dock/components/dock-strip/dock-strip';
import { ApprovalTray } from './features/ai/components/approval-tray/approval-tray';
import type { OrbitPart } from './shell/orbit-part';
import { orbitParts } from './shell/orbit-parts';
import { isBarePath } from './shell/is-bare-path';
import { TitleStripSlot } from './shell/title-strip-slot';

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

  public constructor(
    protected readonly titleStrip: TitleStripSlot,
    @Inject(DOCUMENT) document: Document,
  ) {
    this.isBare = isBarePath(document.location.pathname);
  }
}
