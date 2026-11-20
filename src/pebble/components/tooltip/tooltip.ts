import { AriaDescriber } from '@angular/cdk/a11y';
import {
  createFlexibleConnectedPositionStrategy,
  createOverlayRef,
  createRepositionScrollStrategy,
  OverlayConfig,
  type OverlayRef,
} from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import {
  type ComponentRef,
  Directive,
  effect,
  type EffectCleanupRegisterFn,
  ElementRef,
  Injector,
  input,
  type InputSignal,
  type OnDestroy,
} from '@angular/core';

import { connectedPositions } from '../../core/connected-positions';
import { Placement } from '../../core/placement';
import { TooltipBubble } from '../tooltip-bubble/tooltip-bubble';

/**
 * A short label for a control, shown on hover (after a moment) and at once on keyboard focus, and
 * given to screen readers as the control's description: `<button ... pebbleTooltip="Archive">`.
 * It sits above the control unless `pebbleTooltipPlacement` says otherwise, flipping at the edges;
 * Escape hides it. Icon-only buttons still need an `aria-label`: a tooltip describes, it doesn't name.
 */
@Directive({
  selector: '[pebbleTooltip]',
  host: {
    class: 'pebble-tooltip-trigger',
    '(mouseenter)': 'showSoon()',
    '(mouseleave)': 'hide()',
    '(focusin)': 'show()',
    '(focusout)': 'hide()',
    '(keydown.escape)': 'hide()',
    '(pointerdown)': 'hide()',
  },
})
export class Tooltip implements OnDestroy {
  public readonly pebbleTooltip: InputSignal<string> = input.required<string>();
  public readonly pebbleTooltipPlacement: InputSignal<Placement> = input<Placement>(Placement.Above);
  /** How long the pointer must rest on the control, in milliseconds. */
  public readonly pebbleTooltipDelay: InputSignal<number> = input<number>(500);

  private overlayRef: OverlayRef | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;

  public constructor(
    private readonly host: ElementRef<HTMLElement>,
    private readonly injector: Injector,
    describer: AriaDescriber,
  ) {
    effect((onCleanup: EffectCleanupRegisterFn): void => {
      const text: string = this.pebbleTooltip();
      const element: HTMLElement = this.host.nativeElement;
      if (text === '') {
        return;
      }
      describer.describe(element, text);
      onCleanup((): void => {
        describer.removeDescription(element, text);
      });
    });
  }

  public ngOnDestroy(): void {
    this.cancelTimer();
    this.overlayRef?.dispose();
  }

  protected showSoon(): void {
    this.cancelTimer();
    this.timer = setTimeout((): void => {
      this.show();
    }, this.pebbleTooltipDelay());
  }

  protected show(): void {
    this.cancelTimer();
    const text: string = this.pebbleTooltip();
    if (text === '' || this.overlayRef?.hasAttached() === true) {
      return;
    }
    const overlayRef: OverlayRef = this.overlay();
    const bubble: ComponentRef<TooltipBubble> = overlayRef.attach(new ComponentPortal(TooltipBubble));
    bubble.setInput('text', text);
  }

  protected hide(): void {
    this.cancelTimer();
    this.overlayRef?.detach();
  }

  private overlay(): OverlayRef {
    if (this.overlayRef !== undefined) {
      return this.overlayRef;
    }
    const config: OverlayConfig = new OverlayConfig();
    config.positionStrategy = createFlexibleConnectedPositionStrategy(this.injector, this.host)
      .withPositions(connectedPositions(this.pebbleTooltipPlacement()))
      .withFlexibleDimensions(false)
      .withViewportMargin(8);
    config.scrollStrategy = createRepositionScrollStrategy(this.injector);
    config.panelClass = 'pebble-tooltip-pane';
    this.overlayRef = createOverlayRef(this.injector, config);
    return this.overlayRef;
  }

  private cancelTimer(): void {
    if (this.timer !== undefined) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
  }
}
