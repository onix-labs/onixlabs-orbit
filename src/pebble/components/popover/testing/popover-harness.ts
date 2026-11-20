import { ComponentHarness, type TestElement, TestKey } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives a {@link PopoverTrigger} and its {@link Popover} in tests. The panel is drawn in the
 * overlay container, so it is found from the document root.
 */
export class PopoverHarness extends ComponentHarness {
  public static readonly hostSelector: string = '.pebble-popover-trigger';

  private readonly panel: Locator<TestElement | null> =
    this.documentRootLocatorFactory().locatorForOptional('.popover[role="dialog"]');

  public async isOpen(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-expanded')) === 'true';
  }

  /** Clicks the trigger. */
  public async toggle(): Promise<void> {
    await (await this.host()).click();
  }

  public async getLabel(): Promise<string | null | undefined> {
    return (await this.panel())?.getAttribute('aria-label');
  }

  /** The panel's text, or `undefined` when it is closed. */
  public async getText(): Promise<string | undefined> {
    return (await this.panel())?.text();
  }

  /** Presses Escape inside the open panel. */
  public async pressEscape(): Promise<void> {
    await (await this.panel())?.sendKeys(TestKey.ESCAPE);
  }

  /** Clicks the page outside the popover. */
  public async clickOutside(): Promise<void> {
    await this.documentRootLocatorFactory().rootElement.click();
  }

  public async isTriggerFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }
}
