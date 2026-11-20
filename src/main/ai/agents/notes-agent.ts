import { OrbitPartName } from '@shared/actions/orbit-part-name';

import type { AgentDefinition } from './agent-definition';

/**
 * The notes agent. Wakes only when asked.
 */
export const notesAgent: AgentDefinition = {
  part: OrbitPartName.Notes,
  name: 'Notes agent',
  job: 'Helps the user draft, tidy and find their notes.',
  focus: ['Keep the user’s own words where you can; tidy rather than rewrite.'],
  wakeKinds: [],
  wakeInstruction: '',
  wakeTitle: 'Notes',
};
