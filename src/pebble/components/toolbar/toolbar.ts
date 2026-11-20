import { ChangeDetectionStrategy, Component, ElementRef, input, type InputSignal } from '@angular/core';

import { Orientation } from '../../core/orientation';

const focusableSelector: string = [
  'button:not([disabled])',
  'a[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/**
 * A row of controls that act on one thing (the open mail, the note being edited), following the
 * ARIA toolbar pattern: the arrow keys, Home and End move between its controls. Content marked
 * `pebbleToolbarEnd` is pushed to the far end:
 *
 * ```html
 * <pebble-toolbar label="Message">
 *   <button pebble-button type="button">Reply</button>
 *   <button pebble-button type="button" pebbleToolbarEnd>Delete</button>
 * </pebble-toolbar>
 * ```
 */
@Component({
  selector: 'pebble-toolbar',
  templateUrl: './toolbar.html',
  styleUrl: './toolbar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'toolbar',
    '[attr.aria-label]': 'label()',
    '[attr.aria-orientation]': 'orientation()',
    '[attr.data-orientation]': 'orientation()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class Toolbar {
  public readonly label: InputSignal<string> = input.required<string>();
  public readonly orientation: InputSignal<Orientation> = input<Orientation>(Orientation.Horizontal);

  public constructor(private readonly host: ElementRef<HTMLElement>) {}

  protected onKeydown(event: KeyboardEvent): void {
    const horizontal: boolean = this.orientation() === Orientation.Horizontal;
    const forward: string = horizontal ? 'ArrowRight' : 'ArrowDown';
    const back: string = horizontal ? 'ArrowLeft' : 'ArrowUp';
    // Text fields keep their own arrow keys.
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
      return;
    }
    const controls: Array<HTMLElement> = Array.from(
      this.host.nativeElement.querySelectorAll<HTMLElement>(focusableSelector),
    );
    const target: EventTarget | null = event.target;
    const current: number =
      target instanceof Node ? controls.findIndex((control: HTMLElement): boolean => control.contains(target)) : -1;
    let next: number;
    switch (event.key) {
      case forward:
        next = (current + 1) % controls.length;
        break;
      case back:
        next = (current - 1 + controls.length) % controls.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = controls.length - 1;
        break;
      default:
        return;
    }
    const control: HTMLElement | undefined = controls.at(next);
    if (control !== undefined) {
      event.preventDefault();
      control.focus();
    }
  }
}
