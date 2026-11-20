import { ChangeDetectionStrategy, Component, input, type InputSignal } from '@angular/core';

/**
 * The small label a {@link Tooltip} draws. Hidden from screen readers: the tooltip's text reaches
 * them as its trigger's description instead.
 */
@Component({
  selector: 'pebble-tooltip-bubble',
  templateUrl: './tooltip-bubble.html',
  styleUrl: './tooltip-bubble.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
  },
})
export class TooltipBubble {
  public readonly text: InputSignal<string> = input.required<string>();
}
