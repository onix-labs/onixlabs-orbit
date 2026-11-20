import { ComponentHarness, type TestElement } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives a {@link TextArea} in tests.
 */
export class TextAreaHarness extends ComponentHarness {
  public static readonly hostSelector: string = 'pebble-text-area';

  private readonly textarea: Locator<TestElement> = this.locatorFor('textarea');
  private readonly label: Locator<TestElement> = this.locatorFor('label');
  private readonly error: Locator<TestElement | null> = this.locatorForOptional('.field__error');

  public async getValue(): Promise<string> {
    return (await this.textarea()).getProperty<string>('value');
  }

  /**
   * Replaces the text, as the user would type it.
   * @param value The new text.
   */
  public async setValue(value: string): Promise<void> {
    const textarea: TestElement = await this.textarea();
    await textarea.clear();
    if (value !== '') {
      await textarea.sendKeys(value);
    }
  }

  public async getLabel(): Promise<string> {
    return (await this.label()).text();
  }

  public async getError(): Promise<string | undefined> {
    return (await this.error())?.text();
  }

  public async isDisabled(): Promise<boolean> {
    return (await this.textarea()).getProperty<boolean>('disabled');
  }

  public async isAutoGrowing(): Promise<boolean> {
    return (await this.textarea()).hasClass('field__input--auto-grow');
  }
}
