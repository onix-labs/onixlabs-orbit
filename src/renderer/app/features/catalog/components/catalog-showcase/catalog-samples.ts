import type { CatalogSampleSet } from './catalog-sample-set';

/**
 * The sample data the catalog's components show.
 */
export const catalogSamples: CatalogSampleSet = {
  accounts: [
    { value: 'work', label: 'Work (Outlook)' },
    { value: 'home', label: 'Home (iCloud)' },
    { value: 'old', label: 'Old account', disabled: true },
  ],
  readingPanes: [
    { value: 'right', label: 'On the right', hint: 'Best on a wide window.' },
    { value: 'bottom', label: 'Below the list' },
    { value: 'off', label: 'Off' },
  ],
  path: [
    { value: 'mail', label: 'Mail', icon: 'mail' },
    { value: 'work', label: 'Work' },
    { value: 'invoices', label: 'Invoices' },
  ],
  mails: [
    {
      id: '1',
      from: 'Ada Lovelace',
      subject: 'Notes on the engine',
      preview: 'I have attached the translation with my notes…',
      received: '09:24',
      unread: true,
    },
    {
      id: '2',
      from: 'Grace Hopper',
      subject: 'Found a bug',
      preview: 'A moth, in relay 70. Taped it into the log book.',
      received: 'Yesterday',
      unread: false,
    },
    {
      id: '3',
      from: 'Alan Turing',
      subject: 'Lunch on Thursday?',
      preview: 'The usual place, if the weather holds.',
      received: 'Mon',
      unread: false,
    },
  ],
};
