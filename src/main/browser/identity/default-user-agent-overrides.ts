import type { UserAgentOverride } from './user-agent-override';
import { UserAgentPreset } from './user-agent-preset';

/**
 * The sites Orbit gives another User-Agent out of the box. WhatsApp Web refuses any browser brand it
 * does not know, so it is given Chromium's plain User-Agent.
 */
export const defaultUserAgentOverrides: ReadonlyArray<UserAgentOverride> = [
  { host: 'web.whatsapp.com', preset: UserAgentPreset.Chromium },
];
