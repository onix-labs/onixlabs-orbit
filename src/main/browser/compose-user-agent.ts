import type { UserAgentParts } from './user-agent-parts';

/**
 * Builds the User-Agent the way Chromium-based browsers such as Edge do: Chrome's reduced
 * User-Agent for the running engine, followed by Orbit's own brand token. Ported from Neo.
 *
 * Google rejects sign-in from browsers whose User-Agent claims to be Chrome while their other
 * signals say otherwise, so Orbit names itself honestly rather than borrowing Chrome's identity.
 * @param parts What the User-Agent is built from.
 * @param withBrand Whether to add Orbit's brand; the few sites that refuse unknown brands get none.
 * @returns Returns the User-Agent.
 */
export function composeUserAgent(parts: UserAgentParts, withBrand: boolean = true): string {
  const majorVersion: string = parts.chromiumVersion.split('.')[0] ?? parts.chromiumVersion;
  const chrome: string =
    `Mozilla/5.0 (${platformToken(parts.platform)}) AppleWebKit/537.36 (KHTML, like Gecko) ` +
    `Chrome/${majorVersion}.0.0.0 Safari/537.36`;
  return withBrand ? `${chrome} ${parts.brandName}/${parts.brandVersion}` : chrome;
}

// The frozen platform tokens Chrome has sent since User-Agent reduction.
function platformToken(platform: string): string {
  switch (platform) {
    case 'darwin':
      return 'Macintosh; Intel Mac OS X 10_15_7';
    case 'win32':
      return 'Windows NT 10.0; Win64; x64';
    default:
      return 'X11; Linux x86_64';
  }
}
