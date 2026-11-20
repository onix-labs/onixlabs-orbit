import { DockUserAgent } from '@shared/dock/dock-user-agent';

import { composeUserAgent } from '../browser/compose-user-agent';
import type { UserAgentParts } from '../browser/user-agent-parts';

// Safari's User-Agent has been frozen at this form since Safari 18.
const safariUserAgent: string =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';

/**
 * Builds the User-Agent a docked app sends. Orbit's own is the default; Chrome's is Orbit's
 * without the brand token, since the engine really is Chromium; Safari's is for the few sites that
 * work better with it.
 * @param preset The app's choice.
 * @param parts What Orbit's own User-Agent is built from.
 * @returns Returns the User-Agent.
 */
export function composeDockUserAgent(preset: DockUserAgent, parts: UserAgentParts): string {
  const orbit: string = composeUserAgent(parts);
  switch (preset) {
    case DockUserAgent.Orbit:
      return orbit;
    case DockUserAgent.Chrome:
      return orbit.slice(0, orbit.length - ` ${parts.brandName}/${parts.brandVersion}`.length);
    case DockUserAgent.Safari:
      return safariUserAgent;
  }
}
