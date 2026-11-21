import { UserAgentPreset } from '@shared/browser/user-agent-preset';
import type { UserAgentRule } from '@shared/browser/user-agent-rule';

/**
 * The sites Orbit gives another User-Agent out of the box. WhatsApp Web refuses any browser brand it
 * does not know, so it is given Chromium's plain User-Agent. The user can change or undo any of
 * them in Settings › Browser.
 */
export const defaultUserAgentOverrides: ReadonlyArray<UserAgentRule> = [
  { host: 'web.whatsapp.com', preset: UserAgentPreset.Chromium },
];
