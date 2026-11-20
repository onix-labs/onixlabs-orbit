import { ChangeDetectionStrategy, Component, input, type InputSignal } from '@angular/core';
import { Card } from '@pebble/components/card/card';
import { Icon } from '@pebble/components/icon/icon';

/**
 * Stands in for a part of Orbit that is planned but not built yet. Its inputs come from the route's
 * data.
 */
@Component({
  selector: 'app-placeholder-page',
  imports: [Card, Icon],
  templateUrl: './placeholder-page.html',
  styleUrl: './placeholder-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlaceholderPage {
  public readonly heading: InputSignal<string> = input.required<string>();
  public readonly icon: InputSignal<string> = input.required<string>();
  public readonly epic: InputSignal<string> = input.required<string>();
}
