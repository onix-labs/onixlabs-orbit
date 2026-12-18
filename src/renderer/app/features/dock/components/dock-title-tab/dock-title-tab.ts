import {
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
} from '@angular/core';
import { Icon } from '@pebble/components/icon/icon';
import { DockAppCommand } from '@shared/dock/dock-app-command';
import type { DockAppState } from '@shared/dock/dock-app-state';

import { DockAppIcon } from '../dock-app-icon/dock-app-icon';

/**
 * In app mode, the docked app as the title strip's only tab, from Neo: drawn like the browser's
 * active tab, joined to the app's tile, with its icon and name, and its Back, Forward, Reload and
 * Home buttons (and its settings) where a browser tab's close button would be. It can't be closed
 * or dragged; the app leaves the window by switching back to the browser. It never shows the app's
 * unread count: the side strip does.
 */
@Component({
  selector: 'app-dock-title-tab',
  imports: [Icon, DockAppIcon],
  templateUrl: './dock-title-tab.html',
  styleUrl: './dock-title-tab.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DockTitleTab {
  public readonly app: InputSignal<DockAppState> = input.required<DockAppState>();
  public readonly runCommand: OutputEmitterRef<DockAppCommand> = output<DockAppCommand>();
  public readonly edit: OutputEmitterRef<void> = output();

  protected readonly commands: typeof DockAppCommand = DockAppCommand;
}
