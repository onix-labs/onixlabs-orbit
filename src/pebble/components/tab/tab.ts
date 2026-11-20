import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  type InputSignalWithTransform,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';

import { nextId } from '../../core/next-id';

/**
 * One panel of a {@link Tabs}: its tab's label (and optional icon) and its content, shown only while
 * it is the selected tab: `<pebble-tab value="general" label="General">…</pebble-tab>`.
 */
@Component({
  selector: 'pebble-tab',
  templateUrl: './tab.html',
  styleUrl: './tab.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'tabpanel',
    tabindex: '0',
    '[id]': 'panelId',
    '[attr.aria-labelledby]': 'tabId',
    '[hidden]': '!active()',
  },
})
export class Tab {
  public readonly value: InputSignal<string> = input.required<string>();
  public readonly label: InputSignal<string> = input.required<string>();
  public readonly icon: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly disabled: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });

  /** The id of this panel's tab in its tab list. */
  public readonly tabId: string = nextId('pebble-tab');
  /** The id of this panel. */
  public readonly panelId: string = `${this.tabId}-panel`;
  /** Whether this is the selected tab; its {@link Tabs} decides. */
  public readonly active: Signal<boolean>;
  private readonly isActive: WritableSignal<boolean> = signal<boolean>(false);

  public constructor() {
    this.active = this.isActive.asReadonly();
  }

  /**
   * Shows or hides the panel; called by its {@link Tabs}.
   * @param active Whether this is now the selected tab.
   */
  public setActive(active: boolean): void {
    this.isActive.set(active);
  }
}
