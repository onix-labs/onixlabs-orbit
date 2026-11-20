import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Icon } from '@pebble/components/icon/icon';
import { ToastHost } from '@pebble/components/toast-host/toast-host';

import { AppPath } from './app-path';
import { DownloadsButton } from './features/downloads/components/downloads-button/downloads-button';
import { DockStrip } from './features/dock/components/dock-strip/dock-strip';
import { ApprovalTray } from './features/ai/components/approval-tray/approval-tray';
import type { OrbitPart } from './shell/orbit-part';
import { orbitParts } from './shell/orbit-parts';

/**
 * The window's shell: a title strip the window is dragged by, a side strip of Orbit's parts, and
 * the part being shown.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, ToastHost, DownloadsButton, DockStrip, ApprovalTray],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly parts: ReadonlyArray<OrbitPart> = orbitParts;
  protected readonly settingsPath: AppPath = AppPath.Settings;
}
