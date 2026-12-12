import { describe, expect, it } from 'vitest';

import { describeToolActivity } from './describe-tool-activity';

describe('describeToolActivity', (): void => {
  it('says what the agent is doing, in plain words', (): void => {
    expect(describeToolActivity('mail.list-messages')).toBe('Reading your mail…');
    expect(describeToolActivity('calendar.find-free-time')).toBe('Searching your calendar…');
    expect(describeToolActivity('todos.create-todo')).toBe('Adding to your to-dos…');
    expect(describeToolActivity('browser.search-web')).toBe('Searching the web…');
  });

  it('falls back to where the agent is working', (): void => {
    expect(describeToolActivity('notes.tidy-up')).toBe('Working in your notes…');
  });
});
