import { DockUserAgent } from '@shared/dock/dock-user-agent';

import type { ClientHintHeaders } from '../browser/client-hint-headers';
import { composeClientHints } from '../browser/compose-client-hints';
import type { UserAgentParts } from '../browser/user-agent-parts';

/**
 * Builds the client hints that match a docked app's User-Agent, so the two never contradict each
 * other: Orbit's own, Chrome's brand for the Chrome identity, and none for Safari, which sends none.
 * @param preset The app's choice.
 * @param parts What Orbit's own User-Agent is built from.
 * @returns Returns the hints, or `undefined` when none should be sent.
 */
export function composeDockClientHints(preset: DockUserAgent, parts: UserAgentParts): ClientHintHeaders | undefined {
  switch (preset) {
    case DockUserAgent.Orbit:
      return composeClientHints(parts);
    case DockUserAgent.Chrome:
      return composeClientHints({ ...parts, brandName: 'Google Chrome', brandVersion: parts.chromiumVersion });
    case DockUserAgent.Safari:
      return undefined;
  }
}
