import { ComponentHarness, type TestElement } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives a {@link RadioGroup} in tests.
 */
export class RadioGroupHarness extends ComponentHarness {
  public static readonly hostSelector: string = 'pebble-radio-group';

  private readonly inputs: Locator<Array<TestElement>> = this.locatorForAll('input[type="radio"]');
  private readonly label: Locator<TestElement> = this.locatorFor('.radios__label');

  public async getLabel(): Promise<string> {
    return (await this.label()).text();
  }

  /** The value of the checked option, or `undefined` when none is checked. */
  public async getValue(): Promise<string | undefined> {
    for (const input of await this.inputs()) {
      if (await input.getProperty<boolean>('checked')) {
        return input.getProperty<string>('value');
      }
    }
    return undefined;
  }

  /**
   * Clicks the option with a value, as the user would.
   * @param value The option's value.
   */
  public async choose(value: string): Promise<void> {
    for (const input of await this.inputs()) {
      if ((await input.getProperty<string>('value')) === value) {
        await input.click();
        return;
      }
    }
    throw new Error(`The radio group has no option "${value}".`);
  }

  public async getDisabledValues(): Promise<Array<string>> {
    const disabled: Array<string> = [];
    for (const input of await this.inputs()) {
      if (await input.getProperty<boolean>('disabled')) {
        disabled.push(await input.getProperty<string>('value'));
      }
    }
    return disabled;
  }
}
