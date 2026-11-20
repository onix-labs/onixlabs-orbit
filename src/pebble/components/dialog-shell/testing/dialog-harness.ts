import { ContentContainerComponentHarness, type TestElement, TestKey } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives an open Pebble dialog, and finds harnesses inside it, in tests. Dialogs are drawn in the overlay container, so load it from
 * the document root: `TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(DialogHarness)`.
 */
export class DialogHarness extends ContentContainerComponentHarness {
  public static readonly hostSelector: string = '.cdk-dialog-container';

  private readonly heading: Locator<TestElement> = this.locatorFor('.dialog__heading');
  private readonly body: Locator<TestElement> = this.locatorFor('.dialog__body');
  private readonly closeButton: Locator<TestElement | null> = this.locatorForOptional('.dialog__close');
  private readonly actions: Locator<Array<TestElement>> = this.locatorForAll('[pebbleDialogActions]');

  public async getHeading(): Promise<string> {
    return (await this.heading()).text();
  }

  public async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  public async isModal(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-modal')) === 'true';
  }

  public async getBodyText(): Promise<string> {
    return (await this.body()).text();
  }

  public async getActionLabels(): Promise<Array<string>> {
    return Promise.all((await this.actions()).map(async (action: TestElement): Promise<string> => action.text()));
  }

  /**
   * Clicks the action with a label.
   * @param label The action's label.
   */
  public async clickAction(label: string): Promise<void> {
    for (const action of await this.actions()) {
      if ((await action.text()) === label) {
        await action.click();
        return;
      }
    }
    throw new Error(`The dialog has no action "${label}".`);
  }

  /** Clicks the close button. */
  public async close(): Promise<void> {
    const button: TestElement | null = await this.closeButton();
    if (button === null) {
      throw new Error('The dialog has no close button.');
    }
    await button.click();
  }

  /** Presses Escape in the dialog. */
  public async pressEscape(): Promise<void> {
    await (await this.host()).sendKeys(TestKey.ESCAPE);
  }
}
