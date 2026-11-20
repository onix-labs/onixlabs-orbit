import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  type InputSignalWithTransform,
  output,
  type OutputEmitterRef,
  type Signal,
  signal,
  viewChild,
  type WritableSignal,
} from '@angular/core';

/**
 * A row in a {@link List}: a mail, a to-do, a note. Content marked `pebbleListLeading` (an avatar, an
 * icon, a checkbox) sits before the main content and content marked `pebbleListTrailing` (a date, a
 * badge) after it. An `interactive` row is a button that emits `activated`, and is reached with the
 * arrow keys inside its list:
 *
 * ```html
 * <pebble-list-item interactive [selected]="mail.id === openId()" (activated)="open(mail)">
 *   <pebble-avatar pebbleListLeading [name]="mail.from" />
 *   <strong>{{ mail.subject }}</strong>
 *   <span>{{ mail.preview }}</span>
 *   <time pebbleListTrailing>{{ mail.received }}</time>
 * </pebble-list-item>
 * ```
 */
@Component({
  selector: 'pebble-list-item',
  imports: [NgTemplateOutlet],
  templateUrl: './list-item.html',
  styleUrl: './list-item.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'listitem',
    '[attr.data-selected]': 'selected() ? "" : null',
    '[attr.data-interactive]': 'interactive() ? "" : null',
  },
})
export class ListItem {
  public readonly interactive: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly selected: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly disabled: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly activated: OutputEmitterRef<void> = output();

  /** Whether the keyboard can land on this row: never when it is not interactive or disabled. */
  public readonly focusable: Signal<boolean> = computed<boolean>((): boolean => this.interactive() && !this.disabled());

  protected readonly tabIndex: Signal<number> = computed<number>((): number => (this.tabbable() ? 0 : -1));
  private readonly tabbable: WritableSignal<boolean> = signal<boolean>(true);
  private readonly button: Signal<ElementRef<HTMLButtonElement> | undefined> =
    viewChild<ElementRef<HTMLButtonElement>>('button');

  public constructor(private readonly host: ElementRef<HTMLElement>) {}

  public focus(): void {
    this.button()?.nativeElement.focus();
  }

  /**
   * Whether a node is inside this row.
   * @param node The node, such as an event's target.
   * @returns Returns `true` when the row contains it.
   */
  public contains(node: Node): boolean {
    return this.host.nativeElement.contains(node);
  }

  /**
   * Puts the row in or out of the Tab order; its list keeps exactly one row in it.
   * @param tabbable Whether Tab should reach the row.
   */
  public setTabbable(tabbable: boolean): void {
    this.tabbable.set(tabbable);
  }

  protected activate(): void {
    this.activated.emit();
  }
}
