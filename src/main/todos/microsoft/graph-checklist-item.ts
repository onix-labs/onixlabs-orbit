/**
 * One step of a Microsoft To Do task (`checklistItem`), as far as Orbit reads it.
 */
export interface GraphChecklistItem {
  readonly id: string;
  readonly displayName: string;
  readonly isChecked: boolean;
}
