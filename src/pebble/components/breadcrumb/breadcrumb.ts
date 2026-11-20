import {
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
} from '@angular/core';

import { Icon } from '../icon/icon';
import type { BreadcrumbItem } from './breadcrumb-item';

/**
 * Where the user is, as a trail of steps; every step but the last (the current one) is a button
 * that emits `navigate`: `<pebble-breadcrumb [items]="path()" (navigate)="openFolder($event.value)" />`.
 */
@Component({
  selector: 'pebble-breadcrumb',
  imports: [Icon],
  templateUrl: './breadcrumb.html',
  styleUrl: './breadcrumb.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Breadcrumb {
  public readonly items: InputSignal<ReadonlyArray<BreadcrumbItem>> = input.required<ReadonlyArray<BreadcrumbItem>>();
  public readonly label: InputSignal<string> = input<string>('Breadcrumb');
  public readonly navigate: OutputEmitterRef<BreadcrumbItem> = output<BreadcrumbItem>();

  protected go(item: BreadcrumbItem): void {
    this.navigate.emit(item);
  }
}
