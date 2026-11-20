import type { ClientHintHeaders } from './client-hint-headers';
import type { UserAgentParts } from './user-agent-parts';

/**
 * Builds the client hints that match Orbit's User-Agent. Electron stops sending them once a
 * session's User-Agent is changed, and Google and Microsoft sign-in treat a Chromium browser without
 * them as suspicious, so Orbit sends them itself: Chromium, Orbit's own brand, and the GREASE brand
 * every Chromium browser includes.
 * @param parts What the User-Agent is built from.
 * @param withBrand Whether to name Orbit; it agrees with the User-Agent it goes with.
 * @returns Returns the headers.
 */
export function composeClientHints(parts: UserAgentParts, withBrand: boolean = true): ClientHintHeaders {
  const chromiumMajor: string = parts.chromiumVersion.split('.')[0] ?? parts.chromiumVersion;
  const brandMajor: string = parts.brandVersion.split('.')[0] ?? parts.brandVersion;
  const brand: string = withBrand ? ` "${parts.brandName}";v="${brandMajor}",` : '';
  return {
    'Sec-CH-UA': `"Chromium";v="${chromiumMajor}",${brand} "Not_A Brand";v="24"`,
    'Sec-CH-UA-Mobile': '?0',
    'Sec-CH-UA-Platform': `"${platformName(parts.platform)}"`,
  };
}

function platformName(platform: string): string {
  switch (platform) {
    case 'darwin':
      return 'macOS';
    case 'win32':
      return 'Windows';
    default:
      return 'Linux';
  }
}
