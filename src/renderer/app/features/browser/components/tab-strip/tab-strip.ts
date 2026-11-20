import {
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
} from '@angular/core';
import { Icon } from '@pebble/components/icon/icon';
import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';

/**
 * The window's tabs, in order, with a button for a new one.
 */
@Component({
  selector: 'app-tab-strip',
  imports: [Icon],
  templateUrl: './tab-strip.html',
  styleUrl: './tab-strip.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabStrip {
  public readonly tabs: InputSignal<ReadonlyArray<TabState>> = input.required<ReadonlyArray<TabState>>();
  public readonly activeTabId: InputSignal<TabId | undefined> = input<TabId | undefined>(undefined);
  public readonly activate: OutputEmitterRef<TabId> = output<TabId>();
  public readonly closeTab: OutputEmitterRef<TabId> = output<TabId>();
  public readonly newTab: OutputEmitterRef<void> = output();
}
