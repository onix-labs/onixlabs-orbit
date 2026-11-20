import { CdkTrapFocus } from '@angular/cdk/a11y';
import {
  createFlexibleConnectedPositionStrategy,
  createOverlayRef,
  createRepositionScrollStrategy,
  OverlayConfig,
  type OverlayRef,
} from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  Injector,
  input,
  type InputSignal,
  type OnDestroy,
  output,
  type OutputEmitterRef,
  type Signal,
  signal,
  type TemplateRef,
  viewChild,
  ViewContainerRef,
  type WritableSignal,
} from '@angular/core';

import { connectedPositions } from '../../core/connected-positions';
import { nextId } from '../../core/next-id';
import { Placement } from '../../core/placement';

/**
 * A small panel of content or controls anchored to a {@link PopoverTrigger} (filters, a colour
 * picker, details). It traps focus while open; Escape or a click outside closes it and focus goes
 * back to the trigger. It sits below its trigger unless `placement` says otherwise, flipping at the
 * window's edges:
 *
 * ```html
 * <button pebble-button type="button" [pebblePopoverTrigger]="filters">Filter</button>
 * <pebble-popover #filters label="Filter mail">…</pebble-popover>
 * ```
 */
@Component({
  selector: 'pebble-popover',
  imports: [CdkTrapFocus],
  templateUrl: './popover.html',
  styleUrl: './popover.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Popover implements OnDestroy {
  public readonly label: InputSignal<string> = input.required<string>();
  public readonly placement: InputSignal<Placement> = input<Placement>(Placement.Below);
  public readonly opened: OutputEmitterRef<void> = output();
  public readonly closed: OutputEmitterRef<void> = output();

  /** The id of the open panel, for its trigger's `aria-controls`. */
  public readonly panelId: string = nextId('pebble-popover');
  public readonly isOpen: Signal<boolean>;

  private readonly open: WritableSignal<boolean> = signal<boolean>(false);
  private readonly panel: Signal<TemplateRef<unknown>> = viewChild.required<TemplateRef<unknown>>('panel');
  private overlayRef: OverlayRef | undefined;

  public constructor(
    private readonly injector: Injector,
    private readonly viewContainerRef: ViewContainerRef,
  ) {
    this.isOpen = this.open.asReadonly();
  }

  /**
   * Opens the popover against its trigger, or closes it when it is open.
   * @param origin The trigger.
   */
  public toggle(origin: ElementRef<HTMLElement>): void {
    if (this.open()) {
      this.hide();
    } else {
      this.show(origin);
    }
  }

  /**
   * Opens the popover against its trigger.
   * @param origin The trigger.
   */
  public show(origin: ElementRef<HTMLElement>): void {
    if (this.open()) {
      return;
    }
    const config: OverlayConfig = new OverlayConfig();
    config.positionStrategy = createFlexibleConnectedPositionStrategy(this.injector, origin)
      .withPositions(connectedPositions(this.placement(), true))
      .withViewportMargin(8);
    config.scrollStrategy = createRepositionScrollStrategy(this.injector);
    config.panelClass = 'pebble-popover-pane';
    const overlayRef: OverlayRef = createOverlayRef(this.injector, config);
    overlayRef.attach(new TemplatePortal(this.panel(), this.viewContainerRef));
    overlayRef.outsidePointerEvents().subscribe((event: MouseEvent): void => {
      // The trigger toggles the popover itself.
      if (!(event.target instanceof Node && origin.nativeElement.contains(event.target))) {
        this.hide();
      }
    });
    overlayRef.keydownEvents().subscribe((event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        this.hide();
      }
    });
    this.overlayRef = overlayRef;
    this.open.set(true);
    this.opened.emit();
  }

  /** Closes the popover; focus goes back to the trigger. */
  public hide(): void {
    if (!this.open()) {
      return;
    }
    this.overlayRef?.dispose();
    this.overlayRef = undefined;
    this.open.set(false);
    this.closed.emit();
  }

  public ngOnDestroy(): void {
    this.overlayRef?.dispose();
  }
}
