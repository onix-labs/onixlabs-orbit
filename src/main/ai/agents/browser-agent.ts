import { OrbitPartName } from '@shared/actions/orbit-part-name';

import type { AgentDefinition } from './agent-definition';

/**
 * The browser's agent. It has no wake events on purpose: pages load all the time, and waking on
 * them would spend tokens on everything the user looks at and feed every page to a model. It works
 * only when the user asks (the assistant, or the Ask button in the browser).
 */
export const browserAgent: AgentDefinition = {
  part: OrbitPartName.Browser,
  name: 'Browser agent',
  job: 'Helps with browsing: research that opens its results as tabs, summarising, explaining and comparing pages, filling in forms, tidying tabs, and saving things to notes or to-dos.',
  focus: [
    'For research ("find me travel sites for … on a budget of …"), search, pick the few best results, and open each as a tab.',
    'To summarise, explain or compare pages, read them first; quote only what the pages say.',
    'Fill in a form only with what the user gave you, and say what you will enter before you do.',
    'Save to notes or to-dos with those parts’ actions when the user asks.',
  ],
  wakeKinds: [],
  wakeInstruction: '',
  wakeTitle: 'Browser',
};
