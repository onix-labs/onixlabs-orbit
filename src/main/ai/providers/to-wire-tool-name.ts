/**
 * Turns an action's name into one every provider accepts: tool names may only hold letters,
 * digits, `_` and `-`, so the dot becomes `__` (`mail.read-message` → `mail__read-message`).
 * @param name The action's name.
 * @returns Returns the wire name.
 */
export function toWireToolName(name: string): string {
  return name.replace('.', '__');
}
