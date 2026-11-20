/**
 * Turns a wire tool name back into the action's name (see `toWireToolName`).
 * @param wire The wire name.
 * @returns Returns the action's name.
 */
export function fromWireToolName(wire: string): string {
  return wire.replace('__', '.');
}
