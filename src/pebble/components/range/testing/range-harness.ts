import { ComponentHarness, type TestElement } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives a {@link Range} in tests.
 */
export class RangeHarness extends ComponentHarness {
  public static readonly hostSelector: string = 'pebble-range';

  private readonly input: Locator<TestElement> = this.locatorFor('input[type="range"]');
  private readonly label: Locator<TestElement> = this.locatorFor('label');
  private readonly output: Locator<TestElement | null> = this.locatorForOptional('output');

  public async getValue(): Promise<number> {
    return Number(await (await this.input()).getProperty<string>('value'));
  }

  /**
   * Moves the slider to a value, as dragging it would.
   * @param value The new value.
   */
  public async setValue(value: number): Promise<void> {
    const input: TestElement = await this.input();
    await input.setInputValue(String(value));
    await input.dispatchEvent('input');
  }

  public async getLabel(): Promise<string> {
    return (await this.label()).text();
  }

  public async getShownValue(): Promise<string | undefined> {
    return (await this.output())?.text();
  }

  public async getFilledPercent(): Promise<string> {
    return (await this.input()).getCssValue('--pebble-range-percent');
  }
}
