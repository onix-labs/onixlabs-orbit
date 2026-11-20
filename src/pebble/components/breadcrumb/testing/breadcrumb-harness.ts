import { ComponentHarness, type TestElement } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives a {@link Breadcrumb} in tests.
 */
export class BreadcrumbHarness extends ComponentHarness {
  public static readonly hostSelector: string = 'pebble-breadcrumb';

  private readonly links: Locator<Array<TestElement>> = this.locatorForAll('.crumbs__link');
  private readonly current: Locator<TestElement | null> = this.locatorForOptional('[aria-current="page"]');

  public async getLinkLabels(): Promise<Array<string>> {
    return Promise.all((await this.links()).map(async (link: TestElement): Promise<string> => link.text()));
  }

  public async getCurrentLabel(): Promise<string | undefined> {
    return (await this.current())?.text();
  }

  /**
   * Clicks the step with a label.
   * @param label The step's label.
   */
  public async go(label: string): Promise<void> {
    for (const link of await this.links()) {
      if ((await link.text()) === label) {
        await link.click();
        return;
      }
    }
    throw new Error(`There is no step "${label}" to go to.`);
  }
}
