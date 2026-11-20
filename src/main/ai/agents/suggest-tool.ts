import type { ModelTool } from '../providers/model-tool';

/**
 * The engine's own tool for woken agents: it records a suggestion for the user rather than doing
 * anything. Woken agents have no other way to change anything.
 */
export const suggestTool: ModelTool = {
  name: 'assistant__suggest',
  description:
    'Proposes something to the user, who decides later. Use once per item, with the subject key of the item it is about. Name the action that would carry it out and its exact input, or leave them out for a note with no action.',
  inputSchema: {
    type: 'object',
    properties: {
      subjectKey: { type: 'string', description: 'The subject key of the item this is about, exactly as given.' },
      title: { type: 'string', description: 'A short question or headline, such as "Add this to your calendar?".' },
      body: { type: 'string', description: 'One or two sentences on why.' },
      actionName: { type: 'string', description: 'The action to run if the user accepts, such as calendar.add-event.' },
      actionInput: { type: 'object', description: 'The input for that action.' },
    },
    required: ['subjectKey', 'title', 'body'],
  },
};
