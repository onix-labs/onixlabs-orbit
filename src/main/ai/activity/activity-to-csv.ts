import type { ActivityEntry } from '@shared/ai/activity-entry';

const columns: ReadonlyArray<keyof ActivityEntry> = [
  'id',
  'at',
  'agent',
  'conversationId',
  'actionName',
  'inputSummary',
  'decision',
  'outcome',
  'detail',
];

function cell(value: string | number | undefined): string {
  const text: string = value === undefined ? '' : String(value);
  // A leading =, +, - or @ would run as a formula in a spreadsheet.
  const safe: string = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/**
 * Writes the activity log as CSV, safe to open in a spreadsheet.
 * @param entries The entries.
 * @returns Returns the CSV text.
 */
export function activityToCsv(entries: ReadonlyArray<ActivityEntry>): string {
  const lines: ReadonlyArray<string> = entries.map((entry: ActivityEntry): string =>
    columns.map((column: keyof ActivityEntry): string => cell(entry[column])).join(','),
  );
  return [columns.join(','), ...lines].join('\n') + '\n';
}
