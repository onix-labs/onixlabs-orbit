/**
 * Text from a service made fit for a rule's fields: one line, no control characters, at most 500
 * characters, so a long or odd name never fails the check on its way to the window.
 * @param text The service's text.
 * @returns Returns it cleaned.
 */
export function cleanRuleText(text: string): string {
  return text
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .trim()
    .slice(0, 500);
}
