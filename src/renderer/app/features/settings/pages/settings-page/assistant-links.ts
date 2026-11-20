import type { AssistantLink } from './assistant-link';

/**
 * The assistant's settings pages, which the assistant keeps; Settings only links to them.
 */
export const assistantLinks: ReadonlyArray<AssistantLink> = [
  { path: 'connections', label: 'Connections', icon: 'plug' },
  { path: 'agents', label: 'Agents', icon: 'robot' },
  { path: 'rules', label: 'Rules', icon: 'shield-check' },
  { path: 'usage', label: 'Usage', icon: 'chart-bar' },
];
