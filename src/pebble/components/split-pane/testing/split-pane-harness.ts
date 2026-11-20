import { ComponentHarness, type TestElement, type TestKey } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives a {@link SplitPane} in tests.
 */
export class SplitPaneHarness extends ComponentHarness {
  public static readonly hostSelector: string = 'pebble-split-pane';

  private readonly separators: Locator<Array<TestElement>> = this.locatorForAll('[role="separator"]');

  /** The leading panes' widths, as their dividers report them. */
  public async getSizes(): Promise<Array<number>> {
    return Promise.all(
      (await this.separators()).map(async (separator: TestElement): Promise<number> =>
        Number(await separator.getAttribute('aria-valuenow')),
      ),
    );
  }

  public async getSeparatorLabels(): Promise<Array<string | null>> {
    return Promise.all(
      (await this.separators()).map(async (separator: TestElement): Promise<string | null> =>
        separator.getAttribute('aria-label'),
      ),
    );
  }

  /**
   * Presses a key on a divider, as a keyboard user resizes a pane.
   * @param index The divider, from 0.
   * @param key The key.
   * @param shift Whether Shift is held.
   */
  public async press(index: number, key: TestKey, shift: boolean = false): Promise<void> {
    const separator: TestElement | undefined = (await this.separators()).at(index);
    if (separator === undefined) {
      throw new Error(`The split pane has no divider ${String(index)}.`);
    }
    await separator.sendKeys({ shift }, key);
  }
}
