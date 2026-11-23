/**
 * A page's `prompt()`: its question and the text the field starts with, both the page's own.
 */
export interface PagePromptQuestion {
  readonly message: string;
  readonly value: string;
}
