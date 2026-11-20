import { ChangeDetectionStrategy, Component, input, type InputSignal } from '@angular/core';

import { SkeletonShape } from './skeleton-shape';

/**
 * A shimmering placeholder for content that is still loading. Hidden from screen readers; announce
 * the loading with a {@link Spinner} or `aria-busy` on the region instead:
 * `<pebble-skeleton width="60%" />`, `<pebble-skeleton [shape]="circle" width="2.25rem" />`.
 */
@Component({
  selector: 'pebble-skeleton',
  templateUrl: './skeleton.html',
  styleUrl: './skeleton.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    '[attr.data-shape]': 'shape()',
    '[style.width]': 'width()',
    '[style.height]': 'height() ?? null',
  },
})
export class Skeleton {
  public readonly shape: InputSignal<SkeletonShape> = input<SkeletonShape>(SkeletonShape.Text);
  /** Any CSS length. */
  public readonly width: InputSignal<string> = input<string>('100%');
  /** Any CSS length; by default a line of text, a 4rem block, or as tall as a circle is wide. */
  public readonly height: InputSignal<string | undefined> = input<string | undefined>(undefined);
}
