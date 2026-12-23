import type { PartDescription } from './part-description';

/**
 * What the setup wizard says about each part, in the sidebar's order and with its icons.
 */
export const partDescriptions: ReadonlyArray<PartDescription> = [
  { name: 'Browser', icon: 'planet', text: 'Your tabs, bookmarks and history.' },
  { name: 'Mail', icon: 'envelope-simple-open', text: 'All your inboxes in one place.' },
  { name: 'Calendar', icon: 'calendar-dots', text: 'Your events and invitations.' },
  { name: 'To-dos', icon: 'checkbox', text: 'Lists and reminders, kept on this Mac.' },
  { name: 'Notes', icon: 'notebook', text: 'Anything worth writing down, kept on this Mac.' },
  { name: 'Assistant', icon: 'sparkles', text: 'Help across all of them, once you connect an AI.' },
];
