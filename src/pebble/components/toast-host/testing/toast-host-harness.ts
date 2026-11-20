import { ComponentHarness, type TestElement } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives a {@link ToastHost} in tests.
 */
export class ToastHostHarness extends ComponentHarness {
  public static readonly hostSelector: string = 'pebble-toast-host';

  private readonly toasts: Locator<Array<TestElement>> = this.locatorForAll('.toast');

  public async getMessages(): Promise<Array<string>> {
    return Promise.all(
      (await this.toasts()).map(async (toast: TestElement): Promise<string> => toast.text({ exclude: 'button' })),
    );
  }

  public async getRoles(): Promise<Array<string | null>> {
    return Promise.all(
      (await this.toasts()).map(async (toast: TestElement): Promise<string | null> => toast.getAttribute('role')),
    );
  }

  /**
   * Clicks the action button of the toast at a position.
   * @param index The toast's position, oldest first.
   */
  public async runAction(index: number): Promise<void> {
    await this.clickIn(index, '.toast__action');
  }

  /**
   * Clicks the dismiss button of the toast at a position.
   * @param index The toast's position, oldest first.
   */
  public async dismiss(index: number): Promise<void> {
    await this.clickIn(index, '.toast__close');
  }

  private async clickIn(index: number, selector: string): Promise<void> {
    const button: TestElement | null = await this.locatorForOptional(
      `.toast:nth-child(${String(index + 1)}) ${selector}`,
    )();
    if (button === null) {
      throw new Error(`Toast ${String(index)} has no ${selector} button.`);
    }
    await button.click();
  }
}
