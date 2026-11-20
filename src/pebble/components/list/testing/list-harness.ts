import { ComponentHarness } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';
import { ListItemHarness } from '../../list-item/testing/list-item-harness';

/**
 * Drives a {@link List} in tests.
 */
export class ListHarness extends ComponentHarness {
  public static readonly hostSelector: string = 'pebble-list';

  public readonly getItems: Locator<Array<ListItemHarness>> = this.locatorForAll(ListItemHarness);

  public async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  /**
   * The row at a position.
   * @param index The row's position, from 0.
   * @returns Returns the row's harness.
   */
  public async getItem(index: number): Promise<ListItemHarness> {
    const item: ListItemHarness | undefined = (await this.getItems()).at(index);
    if (item === undefined) {
      throw new Error(`The list has no row ${String(index)}.`);
    }
    return item;
  }
}
