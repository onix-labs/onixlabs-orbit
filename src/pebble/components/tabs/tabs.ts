import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  effect,
  ElementRef,
  input,
  type InputSignal,
  model,
  type ModelSignal,
  type Signal,
  viewChildren,
} from '@angular/core';

import { Orientation } from '../../core/orientation';
import { Icon } from '../icon/icon';
import { Tab } from '../tab/tab';

/**
 * In-page tabs over a set of {@link Tab} panels, following the ARIA tabs pattern: the tab list is one
 * Tab stop, the arrow keys (and Home and End) move between tabs and select them as they go.
 * `selected` is the chosen tab's value; when it names no tab, the first available tab is shown:
 *
 * ```html
 * <pebble-tabs label="Account settings" [(selected)]="section">
 *   <pebble-tab value="general" label="General">…</pebble-tab>
 *   <pebble-tab value="sync" label="Sync" icon="refresh">…</pebble-tab>
 * </pebble-tabs>
 * ```
 *
 * Vertical tabs run down a full-height column beside the panels, which scroll on their own, as a
 * settings window does; the up and down arrows move between them. Content marked
 * `pebbleTabsStart` sits above the tabs in that column, such as a heading.
 */
@Component({
  selector: 'pebble-tabs',
  imports: [Icon],
  templateUrl: './tabs.html',
  styleUrl: './tabs.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-orientation]': 'orientation()',
  },
})
export class Tabs {
  public readonly label: InputSignal<string> = input.required<string>();
  public readonly orientation: InputSignal<Orientation> = input<Orientation>(Orientation.Horizontal);
  public readonly selected: ModelSignal<string> = model<string>('');

  protected readonly tabs: Signal<ReadonlyArray<Tab>> = contentChildren<Tab>(Tab);
  protected readonly activeValue: Signal<string | undefined> = computed<string | undefined>((): string | undefined => {
    const available: Array<Tab> = this.tabs().filter((tab: Tab): boolean => !tab.disabled());
    const chosen: Tab | undefined = available.find((tab: Tab): boolean => tab.value() === this.selected());
    return (chosen ?? available.at(0))?.value();
  });
  private readonly buttons: Signal<ReadonlyArray<ElementRef<HTMLButtonElement>>> =
    viewChildren<ElementRef<HTMLButtonElement>>('tabButton');

  public constructor() {
    effect((): void => {
      const active: string | undefined = this.activeValue();
      for (const tab of this.tabs()) {
        tab.setActive(tab.value() === active);
      }
    });
  }

  protected select(tab: Tab): void {
    if (!tab.disabled()) {
      this.selected.set(tab.value());
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    const tabs: ReadonlyArray<Tab> = this.tabs();
    const available: Array<number> = tabs
      .map((tab: Tab, index: number): number => (tab.disabled() ? -1 : index))
      .filter((index: number): boolean => index >= 0);
    const current: number = available.findIndex(
      (index: number): boolean => tabs[index]?.value() === this.activeValue(),
    );
    let next: number;
    const vertical: boolean = this.orientation() === Orientation.Vertical;
    switch (event.key) {
      case vertical ? 'ArrowDown' : 'ArrowRight':
        next = (current + 1) % available.length;
        break;
      case vertical ? 'ArrowUp' : 'ArrowLeft':
        next = (current - 1 + available.length) % available.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = available.length - 1;
        break;
      default:
        return;
    }
    const index: number | undefined = available.at(next);
    const tab: Tab | undefined = index === undefined ? undefined : tabs[index];
    if (index !== undefined && tab !== undefined) {
      event.preventDefault();
      this.select(tab);
      this.buttons()[index]?.nativeElement.focus();
    }
  }
}
