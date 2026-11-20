import { OrbitPartName } from '@shared/actions/orbit-part-name';

import type { AgentDefinition } from './agent-definition';

/**
 * The to-dos agent. Wakes when a to-do falls due.
 */
export const todosAgent: AgentDefinition = {
  part: OrbitPartName.Todos,
  name: 'To-dos agent',
  job: 'Keeps the user’s to-do lists: adds, updates and removes items.',
  focus: ['Keep to-do titles short and start them with a verb.', 'Ask before removing anything.'],
  wakeKinds: ['todos.todo-due'],
  wakeInstruction:
    'These to-dos are due. For each, suggest the most useful next step: usually moving it to a later date, or marking it done if the user has said so.',
  wakeTitle: 'Due to-dos',
};
