/**
 * One step of a to-do as an outside service holds it (a Microsoft To Do checklist item).
 */
export interface RemoteTodoStep {
  readonly title: string;
  readonly isCompleted: boolean;
}
