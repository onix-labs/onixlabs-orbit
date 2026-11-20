import { ActionEffect } from '@shared/actions/action-effect';
import type { ActionSummary } from '@shared/actions/action-summary';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { describe, expect, it } from 'vitest';

import { isUntrustedSource } from './is-untrusted-source';

function action(name: string, part: OrbitPartName, effect: ActionEffect = ActionEffect.Read): ActionSummary {
  return { name, part, title: name, description: name, effect, inputSchema: {} };
}

describe('isUntrustedSource', (): void => {
  it('fences reads of mail, pages, calendar events and note text', (): void => {
    expect(isUntrustedSource(action('mail.read-message', OrbitPartName.Mail))).toBe(true);
    expect(isUntrustedSource(action('browser.read-page', OrbitPartName.Browser))).toBe(true);
    expect(isUntrustedSource(action('calendar.list-events', OrbitPartName.Calendar))).toBe(true);
    expect(isUntrustedSource(action('notes.read-note', OrbitPartName.Notes))).toBe(true);
    expect(isUntrustedSource(action('notes.search-notes', OrbitPartName.Notes))).toBe(true);
  });

  it('trusts the user’s own lists and anything that is not a read', (): void => {
    expect(isUntrustedSource(action('notes.list-notebooks', OrbitPartName.Notes))).toBe(false);
    expect(isUntrustedSource(action('todos.list-todos', OrbitPartName.Todos))).toBe(false);
    expect(isUntrustedSource(action('mail.send-message', OrbitPartName.Mail, ActionEffect.Send))).toBe(false);
  });
});
