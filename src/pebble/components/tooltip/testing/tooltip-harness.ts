import { ComponentHarness, type TestElement } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives a {@link Tooltip} in tests. The bubble is drawn in the overlay container, so it is found
 * from the document root.
 */
export class TooltipHarness extends ComponentHarness {
  public static readonly hostSelector: string = '.pebble-tooltip-trigger';

  private readonly bubble: Locator<TestElement | null> =
    this.documentRootLocatorFactory().locatorForOptional('pebble-tooltip-bubble');

  /** Shows the tooltip as keyboard focus does. */
  public async show(): Promise<void> {
    await (await this.host()).focus();
  }

  /** Hides the tooltip as moving focus away does. */
  public async hide(): Promise<void> {
    await (await this.host()).blur();
  }

  public async isShown(): Promise<boolean> {
    return (await this.bubble()) !== null;
  }

  /** The bubble's text, or `undefined` when it is hidden. */
  public async getText(): Promise<string | undefined> {
    return (await this.bubble())?.text();
  }

  /** The id list in the trigger's `aria-describedby`. */
  public async getDescribedBy(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-describedby');
  }
}
