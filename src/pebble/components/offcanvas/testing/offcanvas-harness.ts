import { ComponentHarness, type TestElement, TestKey } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives an open {@link Offcanvas} in tests. The sheet is drawn in the overlay container, so load it
 * from the document root: `TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(OffcanvasHarness)`.
 */
export class OffcanvasHarness extends ComponentHarness {
  public static readonly hostSelector: string = '.pebble-side-sheet-pane';

  private readonly container: Locator<TestElement> = this.locatorFor('.cdk-dialog-container');
  private readonly heading: Locator<TestElement> = this.locatorFor('.sheet__heading');
  private readonly body: Locator<TestElement> = this.locatorFor('.sheet__body');
  private readonly closeButton: Locator<TestElement> = this.locatorFor('.sheet__close');

  public async getHeading(): Promise<string> {
    return (await this.heading()).text();
  }

  public async getBodyText(): Promise<string> {
    return (await this.body()).text();
  }

  /** The id of the element that names the sheet. */
  public async getLabelledBy(): Promise<string | null> {
    return (await this.container()).getAttribute('aria-labelledby');
  }

  public async getSide(): Promise<string | null> {
    return (await this.locatorFor('.sheet')()).getAttribute('data-side');
  }

  /** Clicks the close button. */
  public async close(): Promise<void> {
    await (await this.closeButton()).click();
  }

  /** Presses Escape in the sheet. */
  public async pressEscape(): Promise<void> {
    await (await this.container()).sendKeys(TestKey.ESCAPE);
  }
}
