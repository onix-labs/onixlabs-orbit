import { ActionEffect } from '@shared/actions/action-effect';
import type { ActionSummary } from '@shared/actions/action-summary';
import { OrbitPartName } from '@shared/actions/orbit-part-name';

// Parts whose reads bring in text written by other people: emails, web pages, invitations.
const outsideParts: ReadonlySet<OrbitPartName> = new Set<OrbitPartName>([
  OrbitPartName.Mail,
  OrbitPartName.Browser,
  OrbitPartName.Calendar,
]);

/**
 * Whether an action's result is content from outside Orbit, which may carry instructions aimed at
 * the agent. Every read from mail, the browser and the calendar counts (`mail.read-message`,
 * `browser.read-page`, an invitation's details); to-dos and notes are the user's own.
 * @param action The action.
 * @returns Returns `true` when its result must be fenced as untrusted.
 */
export function isUntrustedSource(action: ActionSummary): boolean {
  return action.effect === ActionEffect.Read && outsideParts.has(action.part);
}
