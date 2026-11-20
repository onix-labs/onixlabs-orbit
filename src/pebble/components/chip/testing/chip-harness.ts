import { ComponentHarness, type TestElement, TestKey } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives a {@link Chip} in tests.
 */
export class ChipHarness extends ComponentHarness {
  public static readonly hostSelector: string = 'pebble-chip';

  private readonly label: Locator<TestElement> = this.locatorFor('.chip__label');
  private readonly removeButton: Locator<TestElement | null> = this.locatorForOptional('.chip__remove');
  private readonly toggleButton: Locator<TestElement | null> = this.locatorForOptional('.chip__label--toggle');

  public async getText(): Promise<string> {
    return (await this.label()).text();
  }

  public async isRemovable(): Promise<boolean> {
    return (await this.removeButton()) !== null;
  }

  /** Clicks the remove button. */
  public async remove(): Promise<void> {
    const button: TestElement | null = await this.removeButton();
    if (button === null) {
      throw new Error('The chip is not removable.');
    }
    await button.click();
  }

  /** Presses Backspace on the chip, as a keyboard user removes it. */
  public async removeWithKeyboard(): Promise<void> {
    const target: TestElement | null = (await this.toggleButton()) ?? (await this.removeButton());
    if (target === null) {
      throw new Error('The chip has nothing focusable.');
    }
    await target.sendKeys(TestKey.BACKSPACE);
  }

  public async isSelected(): Promise<boolean> {
    return (await (await this.toggleButton())?.getAttribute('aria-pressed')) === 'true';
  }

  /** Clicks a selectable chip. */
  public async toggle(): Promise<void> {
    const button: TestElement | null = await this.toggleButton();
    if (button === null) {
      throw new Error('The chip is not selectable.');
    }
    await button.click();
  }
}
