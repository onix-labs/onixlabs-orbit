import {
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  model,
  type ModelSignal,
  signal,
  type WritableSignal,
} from '@angular/core';

import type { SplitPaneDrag } from './split-pane-drag';

/** How far one arrow key press moves a divider, in pixels; Shift moves it four times as far. */
const keyboardStep: number = 16;

/**
 * Side-by-side panes with draggable dividers, for the mail layout (folders | list | message). The
 * leading panes have widths in pixels (`sizes`: one width for two panes, two for three); the last
 * pane takes the rest. Content marked `pebbleSplitFirst` and `pebbleSplitSecond` fills the leading
 * panes and the rest fills the last. Each divider is a focusable ARIA window splitter: the arrow keys
 * move it (Shift for bigger steps), Home and End take it to its limits; with `defaultSizes`,
 * double-clicking it puts it back.
 *
 * ```html
 * <pebble-split-pane [(sizes)]="paneSizes" [resizeLabels]="['Resize folders', 'Resize message list']">
 *   <nav pebbleSplitFirst>…</nav>
 *   <pebble-list pebbleSplitSecond label="Inbox">…</pebble-list>
 *   <article>…</article>
 * </pebble-split-pane>
 * ```
 */
@Component({
  selector: 'pebble-split-pane',
  templateUrl: './split-pane.html',
  styleUrl: './split-pane.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-dragging]': 'drag() === undefined ? null : ""',
  },
})
export class SplitPane {
  public readonly sizes: ModelSignal<ReadonlyArray<number>> = model<ReadonlyArray<number>>([280]);
  public readonly minSize: InputSignal<number> = input<number>(160);
  public readonly maxSize: InputSignal<number> = input<number>(640);
  /** The widths double-clicking a divider goes back to, in order; none leaves double-clicks alone. */
  public readonly defaultSizes: InputSignal<ReadonlyArray<number>> = input<ReadonlyArray<number>>([]);
  /** Each divider's accessible name, in order; "Resize pane" when missing. */
  public readonly resizeLabels: InputSignal<ReadonlyArray<string>> = input<ReadonlyArray<string>>([]);

  protected readonly drag: WritableSignal<SplitPaneDrag | undefined> = signal<SplitPaneDrag | undefined>(undefined);

  protected labelFor(index: number): string {
    return this.resizeLabels()[index] ?? 'Resize pane';
  }

  protected onKeydown(event: KeyboardEvent, index: number): void {
    const size: number = this.sizes()[index] ?? this.minSize();
    const step: number = event.shiftKey ? keyboardStep * 4 : keyboardStep;
    let next: number;
    switch (event.key) {
      case 'ArrowLeft':
        next = size - step;
        break;
      case 'ArrowRight':
        next = size + step;
        break;
      case 'Home':
        next = this.minSize();
        break;
      case 'End':
        next = this.maxSize();
        break;
      default:
        return;
    }
    event.preventDefault();
    this.resize(index, next);
  }

  protected resetSize(index: number): void {
    const size: number | undefined = this.defaultSizes()[index];
    if (size !== undefined) {
      this.resize(index, size);
    }
  }

  protected startDrag(event: PointerEvent, index: number): void {
    if (event.button !== 0 || !(event.currentTarget instanceof HTMLElement)) {
      return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus();
    this.drag.set({ index, startX: event.clientX, startSize: this.sizes()[index] ?? this.minSize() });
  }

  protected moveDrag(event: PointerEvent): void {
    const drag: SplitPaneDrag | undefined = this.drag();
    if (drag !== undefined) {
      this.resize(drag.index, drag.startSize + event.clientX - drag.startX);
    }
  }

  protected endDrag(event: PointerEvent): void {
    if (this.drag() !== undefined && event.currentTarget instanceof HTMLElement) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    this.drag.set(undefined);
  }

  private resize(index: number, size: number): void {
    const clamped: number = Math.round(Math.min(this.maxSize(), Math.max(this.minSize(), size)));
    if (this.sizes()[index] !== clamped) {
      this.sizes.set(this.sizes().map((current: number, at: number): number => (at === index ? clamped : current)));
    }
  }
}
