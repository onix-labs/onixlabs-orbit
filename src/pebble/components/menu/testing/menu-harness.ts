import { ComponentHarness, type TestElement, TestKey } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives a {@link MenuTrigger} and the {@link Menu} it opens in tests. The menu is drawn in the
 * overlay container, outside the trigger, so its items are found from the document root.
 */
export class MenuHarness extends ComponentHarness {
  public static readonly hostSelector: string = '.pebble-menu-trigger';

  private readonly items: Locator<Array<TestElement>> =
    this.documentRootLocatorFactory().locatorForAll('[pebble-menu-item]');
  private readonly headers: Locator<Array<TestElement>> =
    this.documentRootLocatorFactory().locatorForAll('pebble-menu-header');

  public async isOpen(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-expanded')) === 'true';
  }

  /** Clicks the trigger, if the menu is not already open. */
  public async open(): Promise<void> {
    if (!(await this.isOpen())) {
      await (await this.host()).click();
    }
  }

  /** Opens the menu from the keyboard (the down arrow on the trigger), which focuses its first item. */
  public async openWithKeyboard(): Promise<void> {
    await (await this.host()).sendKeys(TestKey.DOWN_ARROW);
  }

  public async getItemLabels(): Promise<Array<string>> {
    return Promise.all(
      (await this.items()).map(async (item: TestElement): Promise<string> => {
        const label: string = await item.text({ exclude: 'pebble-kbd' });
        return label.trim();
      }),
    );
  }

  public async getHeaders(): Promise<Array<string>> {
    return Promise.all((await this.headers()).map(async (header: TestElement): Promise<string> => header.text()));
  }

  /**
   * Clicks the item with a label.
   * @param label The item's label.
   */
  public async clickItem(label: string): Promise<void> {
    await (await this.item(label)).click();
  }

  /**
   * Whether the item with a label is unavailable.
   * @param label The item's label.
   * @returns Returns `true` when it is disabled.
   */
  public async isItemDisabled(label: string): Promise<boolean> {
    return (await (await this.item(label)).getAttribute('aria-disabled')) === 'true';
  }

  /**
   * Focuses the item with a label and presses a key on it.
   * @param label The item's label.
   * @param key The key.
   */
  public async pressOnItem(label: string, key: TestKey): Promise<void> {
    const item: TestElement = await this.item(label);
    await item.focus();
    await item.sendKeys(key);
  }

  public async getFocusedItemLabel(): Promise<string | undefined> {
    for (const item of await this.items()) {
      if (await item.isFocused()) {
        return (await item.text({ exclude: 'pebble-kbd' })).trim();
      }
    }
    return undefined;
  }

  private async item(label: string): Promise<TestElement> {
    for (const item of await this.items()) {
      if ((await item.text({ exclude: 'pebble-kbd' })).trim() === label) {
        return item;
      }
    }
    throw new Error(`The menu has no item "${label}".`);
  }
}
