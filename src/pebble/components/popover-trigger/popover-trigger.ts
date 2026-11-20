import { Directive, ElementRef, input, type InputSignal } from '@angular/core';

import type { Popover } from '../popover/popover';

/**
 * Opens and closes a {@link Popover} from a button: `[pebblePopoverTrigger]="popover"`, where
 * `popover` is a template reference to a `<pebble-popover>`. Carries `aria-haspopup="dialog"`,
 * `aria-expanded` and, while open, `aria-controls`.
 */
@Directive({
  selector: '[pebblePopoverTrigger]',
  host: {
    class: 'pebble-popover-trigger',
    'aria-haspopup': 'dialog',
    '[attr.aria-expanded]': 'pebblePopoverTrigger().isOpen()',
    '[attr.aria-controls]': 'pebblePopoverTrigger().isOpen() ? pebblePopoverTrigger().panelId : null',
    '(click)': 'toggle()',
  },
})
export class PopoverTrigger {
  public readonly pebblePopoverTrigger: InputSignal<Popover> = input.required<Popover>();

  public constructor(private readonly host: ElementRef<HTMLElement>) {}

  protected toggle(): void {
    this.pebblePopoverTrigger().toggle(this.host);
  }
}
