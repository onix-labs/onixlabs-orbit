/**
 * The query that asks a part to start something new (File › New, ⌘N): a new event in the calendar,
 * a new to-do, a new note. The part clears it at once so the same menu item works again.
 */
export const newItemQuery: Readonly<Record<string, string>> = { new: '1' };
