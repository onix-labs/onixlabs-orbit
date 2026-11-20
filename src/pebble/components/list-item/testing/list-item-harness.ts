import { ComponentHarness, type TestElement, TestKey } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives a {@link ListItem} in tests.
 */
export class ListItemHarness extends ComponentHarness {
  public static readonly hostSelector: string = 'pebble-list-item';

  private readonly row: Locator<TestElement> = this.locatorFor('.item');
  private readonly content: Locator<TestElement> = this.locatorFor('.item__content');
  private readonly trailing: Locator<TestElement> = this.locatorFor('.item__trailing');

  public async getText(): Promise<string> {
    return (await this.content()).text();
  }

  public async getTrailingText(): Promise<string> {
    return (await this.trailing()).text();
  }

  public async isSelected(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-selected')) !== null;
  }

  public async isFocused(): Promise<boolean> {
    return (await this.row()).isFocused();
  }

  public async isTabbable(): Promise<boolean> {
    return (await (await this.row()).getAttribute('tabindex')) === '0';
  }

  public async focus(): Promise<void> {
    await (await this.row()).focus();
  }

  /** Clicks the row. */
  public async click(): Promise<void> {
    await (await this.row()).click();
  }

  /**
   * Presses a key on the row, as a keyboard user would.
   * @param key The key.
   */
  public async press(key: TestKey): Promise<void> {
    await (await this.row()).sendKeys(key);
  }
}
