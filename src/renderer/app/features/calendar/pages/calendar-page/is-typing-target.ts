/**
 * Whether a key press belongs to a field (or an open dialog) rather than to the calendar's
 * shortcuts.
 * @param target The event's target.
 * @returns Returns `true` when shortcuts should leave it alone.
 */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target.closest('.cdk-overlay-container') !== null
  );
}
