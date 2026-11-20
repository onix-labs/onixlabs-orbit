import { ComponentHarness, type TestElement } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives a {@link Select} in tests.
 */
export class SelectHarness extends ComponentHarness {
  public static readonly hostSelector: string = 'pebble-select';

  private readonly select: Locator<TestElement> = this.locatorFor('select');
  private readonly label: Locator<TestElement> = this.locatorFor('label');
  private readonly options: Locator<Array<TestElement>> = this.locatorForAll('option');

  public async getValue(): Promise<string> {
    return (await this.select()).getProperty<string>('value');
  }

  /**
   * Chooses the option with a value, as the user would.
   * @param value The option's value.
   */
  public async choose(value: string): Promise<void> {
    await (await this.select()).selectOptions(await this.indexOf(value));
  }

  public async getLabel(): Promise<string> {
    return (await this.label()).text();
  }

  public async getOptionLabels(): Promise<Array<string>> {
    return Promise.all((await this.options()).map(async (option: TestElement): Promise<string> => option.text()));
  }

  public async isDisabled(): Promise<boolean> {
    return (await this.select()).getProperty<boolean>('disabled');
  }

  private async indexOf(value: string): Promise<number> {
    const values: Array<string> = await Promise.all(
      (await this.options()).map(async (option: TestElement): Promise<string> => option.getProperty<string>('value')),
    );
    const index: number = values.indexOf(value);
    if (index < 0) {
      throw new Error(`The select has no option "${value}".`);
    }
    return index;
  }
}
