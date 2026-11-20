import { ComponentHarness, type TestElement } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives a {@link Checkbox} in tests.
 */
export class CheckboxHarness extends ComponentHarness {
  public static readonly hostSelector: string = 'pebble-checkbox';

  private readonly input: Locator<TestElement> = this.locatorFor('input');
  private readonly label: Locator<TestElement> = this.locatorFor('.choice__label');

  public async isChecked(): Promise<boolean> {
    return (await this.input()).getProperty<boolean>('checked');
  }

  public async isIndeterminate(): Promise<boolean> {
    return (await this.input()).getProperty<boolean>('indeterminate');
  }

  public async isDisabled(): Promise<boolean> {
    return (await this.input()).getProperty<boolean>('disabled');
  }

  public async getLabel(): Promise<string> {
    return (await this.label()).text();
  }

  /** Clicks the checkbox, as the user would. */
  public async toggle(): Promise<void> {
    await (await this.input()).click();
  }
}
