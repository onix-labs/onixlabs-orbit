import { OrbitPartName } from '@shared/actions/orbit-part-name';

import type { AgentDefinition } from './agent-definition';

/**
 * The notes agent. Wakes when the user saves a note on purpose (never on each autosave), once per
 * note, to offer the to-dos and events written in it; otherwise only when asked.
 */
export const notesAgent: AgentDefinition = {
  part: OrbitPartName.Notes,
  name: 'Notes agent',
  job: 'Helps the user draft, tidy and find their notes.',
  focus: ['Keep the user’s own words where you can; tidy rather than rewrite.'],
  wakeKinds: ['notes.note-saved'],
  wakeInstruction:
    'The user saved these notes. Read each one. Only if it plainly lists things to do or dated plans, suggest one to-do or calendar event for each, citing the line it came from. Otherwise suggest nothing: most notes need nothing from you.',
  wakeTitle: 'Notes',
};
