import { ComponentHarness, type TestElement, type TestKey } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives a {@link Tabs} in tests.
 */
export class TabsHarness extends ComponentHarness {
  public static readonly hostSelector: string = 'pebble-tabs';

  private readonly tabs: Locator<Array<TestElement>> = this.locatorForAll('[role="tab"]');
  private readonly panels: Locator<Array<TestElement>> = this.locatorForAll('[role="tabpanel"]');

  public async getTabLabels(): Promise<Array<string>> {
    return Promise.all((await this.tabs()).map(async (tab: TestElement): Promise<string> => tab.text()));
  }

  /** The label of the selected tab, or `undefined` when none is selected. */
  public async getSelectedLabel(): Promise<string | undefined> {
    for (const tab of await this.tabs()) {
      if ((await tab.getAttribute('aria-selected')) === 'true') {
        return tab.text();
      }
    }
    return undefined;
  }

  /** The text of the panel that is showing, or `undefined` when none is. */
  public async getVisiblePanelText(): Promise<string | undefined> {
    for (const panel of await this.panels()) {
      if (!(await panel.getProperty<boolean>('hidden'))) {
        return panel.text();
      }
    }
    return undefined;
  }

  /**
   * Clicks the tab with a label.
   * @param label The tab's label.
   */
  public async select(label: string): Promise<void> {
    await (await this.tabWithLabel(label)).click();
  }

  /**
   * Presses a key on the tab with a label.
   * @param label The tab's label.
   * @param key The key.
   */
  public async press(label: string, key: TestKey): Promise<void> {
    await (await this.tabWithLabel(label)).sendKeys(key);
  }

  public async getFocusedLabel(): Promise<string | undefined> {
    for (const tab of await this.tabs()) {
      if (await tab.isFocused()) {
        return tab.text();
      }
    }
    return undefined;
  }

  private async tabWithLabel(label: string): Promise<TestElement> {
    for (const tab of await this.tabs()) {
      if ((await tab.text()) === label) {
        return tab;
      }
    }
    throw new Error(`There is no tab "${label}".`);
  }
}
