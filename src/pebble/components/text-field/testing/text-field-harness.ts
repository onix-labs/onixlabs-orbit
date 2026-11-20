import { ComponentHarness, type TestElement } from '@angular/cdk/testing';

import type { Locator } from '../../../testing/locator';

/**
 * Drives a {@link TextField} in tests.
 */
export class TextFieldHarness extends ComponentHarness {
  public static readonly hostSelector: string = 'pebble-text-field';

  private readonly input: Locator<TestElement> = this.locatorFor('input');
  private readonly label: Locator<TestElement> = this.locatorFor('label');
  private readonly error: Locator<TestElement | null> = this.locatorForOptional('.field__error');
  private readonly hint: Locator<TestElement | null> = this.locatorForOptional('.field__hint');

  public async getValue(): Promise<string> {
    return (await this.input()).getProperty<string>('value');
  }

  /**
   * Replaces the text, as the user would type it.
   * @param value The new text.
   */
  public async setValue(value: string): Promise<void> {
    const input: TestElement = await this.input();
    await input.clear();
    if (value !== '') {
      await input.sendKeys(value);
    }
  }

  public async blur(): Promise<void> {
    await (await this.input()).blur();
  }

  public async getLabel(): Promise<string> {
    return (await this.label()).text();
  }

  public async getError(): Promise<string | undefined> {
    return (await this.error())?.text();
  }

  public async getHint(): Promise<string | undefined> {
    return (await this.hint())?.text();
  }

  public async isInvalid(): Promise<boolean> {
    return (await (await this.input()).getAttribute('aria-invalid')) === 'true';
  }

  public async isDisabled(): Promise<boolean> {
    return (await this.input()).getProperty<boolean>('disabled');
  }

  public async getType(): Promise<string> {
    return (await this.input()).getProperty<string>('type');
  }
}
