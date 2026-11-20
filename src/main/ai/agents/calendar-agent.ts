import { OrbitPartName } from '@shared/actions/orbit-part-name';

import type { AgentDefinition } from './agent-definition';

/**
 * The calendar agent. Wakes when an invitation arrives.
 */
export const calendarAgent: AgentDefinition = {
  part: OrbitPartName.Calendar,
  name: 'Calendar agent',
  job: 'Keeps the user’s calendar in order: cleans it up, books appointments, and handles invitations.',
  focus: [
    'Check for clashes before proposing a time.',
    'Accepting, declining or booking needs the user’s approval; propose first.',
  ],
  wakeKinds: ['calendar.invitation-received'],
  wakeInstruction:
    'An invitation arrived. Check the calendar for clashes, then suggest accepting it (or declining it, if it clashes) with the calendar part’s action, and say why in one sentence.',
  wakeTitle: 'New invitation',
};
