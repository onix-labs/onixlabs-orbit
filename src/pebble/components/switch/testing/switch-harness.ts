import { ComponentHarness, type TestElement } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives a {@link Switch} in tests.
 */
export class SwitchHarness extends ComponentHarness {
  public static readonly hostSelector: string = 'pebble-switch';

  private readonly input: Locator<TestElement> = this.locatorFor('input[role="switch"]');
  private readonly label: Locator<TestElement> = this.locatorFor('.switch__label');

  public async isOn(): Promise<boolean> {
    return (await this.input()).getProperty<boolean>('checked');
  }

  public async isDisabled(): Promise<boolean> {
    return (await this.input()).getProperty<boolean>('disabled');
  }

  public async getLabel(): Promise<string> {
    return (await this.label()).text();
  }

  /** Clicks the switch, as the user would. */
  public async toggle(): Promise<void> {
    await (await this.input()).click();
  }
}
