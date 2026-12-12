/**
 * The columns of Orbit's CSV export, in order. Steps are one per line inside their cell, each
 * starting `[x]` or `[ ]`.
 */
export const todosCsvColumns: ReadonlyArray<string> = [
  'list',
  'section',
  'title',
  'notes',
  'due_date',
  'due_time',
  'time_zone',
  'start_date',
  'reminder_at',
  'repeat',
  'priority',
  'flagged',
  'completed_at',
  'tags',
  'steps',
];
