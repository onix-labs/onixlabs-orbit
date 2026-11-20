import { ActionEffect } from '@shared/actions/action-effect';
import type { ActionSummary } from '@shared/actions/action-summary';
import { OrbitPartName } from '@shared/actions/orbit-part-name';

// Notes are the user's own, but they can hold anything: imported files, Notion exports, an email
// saved from mail or a page saved from the browser. Reading their text counts as outside content;
// listing notebooks does not.
const outsideNoteReads: ReadonlySet<string> = new Set<string>(['notes.read-note', 'notes.search-notes']);

// Parts whose reads bring in text written by other people: emails, web pages, invitations.
const outsideParts: ReadonlySet<OrbitPartName> = new Set<OrbitPartName>([
  OrbitPartName.Mail,
  OrbitPartName.Browser,
  OrbitPartName.Calendar,
]);

/**
 * Whether an action's result is content from outside Orbit, which may carry instructions aimed at
 * the agent. Every read from mail, the browser and the calendar counts (`mail.read-message`,
 * `browser.read-page`, an invitation's title and notes in `calendar.list-events`), and reading a
 * note's text (`notes.read-note`, `notes.search-notes`), since notes may be imported or saved from
 * mail and web pages. To-dos are the user's own.
 * @param action The action.
 * @returns Returns `true` when its result must be fenced as untrusted.
 */
export function isUntrustedSource(action: ActionSummary): boolean {
  return action.effect === ActionEffect.Read && (outsideParts.has(action.part) || outsideNoteReads.has(action.name));
}
