import { EditScope } from '@shared/calendar/models/edit-scope';
import { describe, expect, it } from 'vitest';

import { deleteUndoRefusal } from './delete-undo-refusal';

describe('deleteUndoRefusal', (): void => {
  it('says the account can’t bring back one deleted date', (): void => {
    expect(deleteUndoRefusal(EditScope.Occurrence, 'Outlook')).toBe(
      'Outlook can’t bring back one deleted date of a series, so this can’t be undone.',
    );
  });

  it('says a series cut short or deleted can’t be put back', (): void => {
    expect(deleteUndoRefusal(EditScope.Following, 'Google Calendar')).toContain('cut short');
    expect(deleteUndoRefusal(EditScope.Series, 'Google Calendar')).toContain('deleted series');
  });
});
