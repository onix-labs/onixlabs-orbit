import { ComponentHarness, type TestElement } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives a {@link Notice} in tests.
 */
export class NoticeHarness extends ComponentHarness {
  public static readonly hostSelector: string = 'pebble-notice';

  private readonly heading: Locator<TestElement | null> = this.locatorForOptional('.notice__heading');
  private readonly body: Locator<TestElement> = this.locatorFor('.notice__body');
  private readonly dismissButton: Locator<TestElement | null> = this.locatorForOptional('.notice__dismiss');

  public async getRole(): Promise<string | null> {
    return (await this.host()).getAttribute('role');
  }

  public async getHeading(): Promise<string | undefined> {
    return (await this.heading())?.text();
  }

  public async getText(): Promise<string> {
    return (await this.body()).text();
  }

  public async isDismissible(): Promise<boolean> {
    return (await this.dismissButton()) !== null;
  }

  /** Clicks the dismiss button. */
  public async dismiss(): Promise<void> {
    const button: TestElement | null = await this.dismissButton();
    if (button === null) {
      throw new Error('The notice is not dismissible.');
    }
    await button.click();
  }
}
