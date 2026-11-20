import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  contentChildren,
  effect,
  input,
  type InputSignal,
  type InputSignalWithTransform,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';

import { ListItem } from '../list-item/list-item';

/**
 * A vertical list of {@link ListItem} rows on a raised panel (or `flush`, without one). Interactive
 * rows are one Tab stop: the arrow keys, Home and End move between them, and Tab leaves the list.
 * `<pebble-list label="Inbox"> @for (...) { <pebble-list-item ...> } </pebble-list>`.
 */
@Component({
  selector: 'pebble-list',
  templateUrl: './list.html',
  styleUrl: './list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'list',
    '[attr.aria-label]': 'label() ?? null',
    '[attr.data-flush]': 'flush() ? "" : null',
    '(keydown)': 'onKeydown($event)',
    '(focusin)': 'onFocusIn($event)',
  },
})
export class List {
  public readonly label: InputSignal<string | undefined> = input<string | undefined>(undefined);
  /** Drops the panel, for a list that fills a pane of its own. */
  public readonly flush: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });

  private readonly items: Signal<ReadonlyArray<ListItem>> = contentChildren<ListItem>(ListItem);
  private readonly activeItem: WritableSignal<ListItem | undefined> = signal<ListItem | undefined>(undefined);

  public constructor() {
    // Exactly one row is in the Tab order: the last one the user was on, else the selected one, else the first.
    effect((): void => {
      const items: ReadonlyArray<ListItem> = this.items();
      const focusable: Array<ListItem> = items.filter((item: ListItem): boolean => item.focusable());
      const active: ListItem | undefined = this.activeItem();
      const tabbable: ListItem | undefined =
        (active !== undefined && focusable.includes(active) ? active : undefined) ??
        focusable.find((item: ListItem): boolean => item.selected()) ??
        focusable.at(0);
      for (const item of items) {
        item.setTabbable(item === tabbable);
      }
    });
  }

  protected onKeydown(event: KeyboardEvent): void {
    const focusable: Array<ListItem> = this.items().filter((item: ListItem): boolean => item.focusable());
    const target: EventTarget | null = event.target;
    const current: number =
      target instanceof Node ? focusable.findIndex((item: ListItem): boolean => item.contains(target)) : -1;
    const last: number = focusable.length - 1;
    let next: number;
    switch (event.key) {
      case 'ArrowDown':
        next = Math.min(current + 1, last);
        break;
      case 'ArrowUp':
        next = Math.max(current - 1, 0);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = last;
        break;
      default:
        return;
    }
    const item: ListItem | undefined = focusable.at(next);
    if (item !== undefined) {
      event.preventDefault();
      item.focus();
      this.activeItem.set(item);
    }
  }

  protected onFocusIn(event: FocusEvent): void {
    const target: EventTarget | null = event.target;
    if (!(target instanceof Node)) {
      return;
    }
    const item: ListItem | undefined = this.items().find((candidate: ListItem): boolean => candidate.contains(target));
    if (item?.focusable() === true) {
      this.activeItem.set(item);
    }
  }
}
