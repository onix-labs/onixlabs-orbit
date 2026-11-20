import type { SelectOption } from '@pebble/components/select/select-option';

/**
 * The reminders the dialog offers, in minutes before the start; empty for none.
 */
export const reminderOptions: ReadonlyArray<SelectOption> = [
  { value: '', label: 'No reminder' },
  { value: '0', label: 'At the start' },
  { value: '5', label: '5 minutes before' },
  { value: '10', label: '10 minutes before' },
  { value: '15', label: '15 minutes before' },
  { value: '30', label: '30 minutes before' },
  { value: '60', label: '1 hour before' },
  { value: '120', label: '2 hours before' },
  { value: '1440', label: '1 day before' },
  { value: '10080', label: '1 week before' },
];
