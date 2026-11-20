import { ComponentHarness, type TestElement } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives a {@link NavItem} in tests.
 */
export class NavItemHarness extends ComponentHarness {
  public static readonly hostSelector: string = '[pebble-nav-item]';

  private readonly label: Locator<TestElement> = this.locatorFor('.nav-item__label');
  private readonly count: Locator<TestElement | null> = this.locatorForOptional('.nav-item__count');

  public async getLabel(): Promise<string> {
    return (await this.label()).text();
  }

  public async getCount(): Promise<string | undefined> {
    return (await this.count())?.text();
  }

  public async isActive(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-current')) === 'page';
  }

  public async click(): Promise<void> {
    await (await this.host()).click();
  }
}
