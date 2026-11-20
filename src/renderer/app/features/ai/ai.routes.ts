import type { Routes } from '@angular/router';

import { AiPath } from './ai-path';
import { ActivityPage } from './pages/activity-page/activity-page';
import { AgentsPage } from './pages/agents-page/agents-page';
import { AssistantPage } from './pages/assistant-page/assistant-page';
import { ConnectionsPage } from './pages/connections-page/connections-page';
import { RulesPage } from './pages/rules-page/rules-page';
import { SuggestionsPage } from './pages/suggestions-page/suggestions-page';
import { UsagePage } from './pages/usage-page/usage-page';

/**
 * The assistant's routes: chat, suggestions, and the AI settings (connections, agents, rules,
 * activity and usage).
 */
export const aiRoutes: Routes = [
  { path: AiPath.Chat, pathMatch: 'full', title: 'Assistant · Orbit', component: AssistantPage },
  { path: AiPath.Suggestions, title: 'Suggestions · Orbit', component: SuggestionsPage },
  { path: AiPath.Connections, title: 'AI connections · Orbit', component: ConnectionsPage },
  { path: AiPath.Agents, title: 'Agents · Orbit', component: AgentsPage },
  { path: AiPath.Rules, title: 'Rules · Orbit', component: RulesPage },
  { path: AiPath.Activity, title: 'Activity · Orbit', component: ActivityPage },
  { path: AiPath.Usage, title: 'Usage · Orbit', component: UsagePage },
];
