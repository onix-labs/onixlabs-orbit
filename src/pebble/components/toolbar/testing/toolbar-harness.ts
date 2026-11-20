import { ComponentHarness, type TestElement, type TestKey } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives a {@link Toolbar} in tests.
 */
export class ToolbarHarness extends ComponentHarness {
  public static readonly hostSelector: string = 'pebble-toolbar';

  private readonly buttons: Locator<Array<TestElement>> = this.locatorForAll('button');

  public async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  public async getButtonLabels(): Promise<Array<string>> {
    return Promise.all((await this.buttons()).map(async (button: TestElement): Promise<string> => button.text()));
  }

  /**
   * Focuses the button at a position.
   * @param index The button's position, from 0.
   */
  public async focusButton(index: number): Promise<void> {
    await (await this.button(index)).focus();
  }

  /**
   * Presses a key on the button at a position.
   * @param index The button's position, from 0.
   * @param key The key.
   */
  public async press(index: number, key: TestKey): Promise<void> {
    await (await this.button(index)).sendKeys(key);
  }

  /** The label of the focused button, or `undefined` when focus is elsewhere. */
  public async getFocusedLabel(): Promise<string | undefined> {
    for (const button of await this.buttons()) {
      if (await button.isFocused()) {
        return button.text();
      }
    }
    return undefined;
  }

  private async button(index: number): Promise<TestElement> {
    const button: TestElement | undefined = (await this.buttons()).at(index);
    if (button === undefined) {
      throw new Error(`The toolbar has no button ${String(index)}.`);
    }
    return button;
  }
}
