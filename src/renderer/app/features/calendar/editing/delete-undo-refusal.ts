import { EditScope } from '@shared/calendar/models/edit-scope';

/**
 * Why deleting from an Outlook or Google series can't be undone: the account can't bring back a
 * deleted occurrence, nor a series cut short or deleted as it was (with its changed dates and the
 * answers of the people invited).
 * @param scope What was deleted.
 * @param account What the user calls the account: "Outlook", "Google Calendar".
 * @returns Returns the reason.
 */
export function deleteUndoRefusal(scope: EditScope, account: string): string {
  switch (scope) {
    case EditScope.Occurrence:
      return `${account} can’t bring back one deleted date of a series, so this can’t be undone.`;
    case EditScope.Following:
      return `${account} can’t put back a series once it is cut short, so this can’t be undone.`;
    case EditScope.Series:
      return `${account} can’t bring back a deleted series as it was, so this can’t be undone.`;
  }
}
