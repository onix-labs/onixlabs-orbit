import { AiPath } from '../../ai-path';
import type { AiNavLink } from './ai-nav-link';

/**
 * The assistant's pages, in the order the navigation shows them.
 */
export const aiNavLinks: ReadonlyArray<AiNavLink> = [
  { path: AiPath.Chat, label: 'Chat', icon: 'message-chatbot' },
  { path: AiPath.Suggestions, label: 'Suggestions', icon: 'bulb' },
  { path: AiPath.Connections, label: 'Connections', icon: 'plug-connected' },
  { path: AiPath.Agents, label: 'Agents', icon: 'robot' },
  { path: AiPath.Rules, label: 'Rules', icon: 'shield-check' },
  { path: AiPath.Activity, label: 'Activity', icon: 'list-details' },
  { path: AiPath.Usage, label: 'Usage', icon: 'chart-bar' },
];
