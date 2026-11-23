import { maximumMailtoLength } from '@shared/web/parse-mailto-url';

import { AppLinkKind } from './app-link-kind';

/** Longer than any app link needs; longer ones are refused rather than handed to an app. */
const maximumLength: number = 4096;

// RFC 3986's scheme, as the URL parser reads it.
const scheme: RegExp = /^[a-z][a-z0-9+.-]*:$/;

/**
 * Schemes never handed to another app, whatever is installed: local files and scripts, the
 * browser's and Orbit's own pages, network shares and remote logins (which can mount a share or
 * send the user's credentials), app installers, and the system's settings and help.
 */
const refused: ReadonlySet<string> = new Set<string>([
  'about:',
  'afp:',
  'app:',
  'blob:',
  'chrome:',
  'chrome-extension:',
  'chrome-untrusted:',
  'cifs:',
  'data:',
  'devtools:',
  'file:',
  'filesystem:',
  'ftp:',
  'help:',
  'http:',
  'https:',
  'intent:',
  'itms-services:',
  'jar:',
  'javascript:',
  'ms-msdt:',
  'ms-officecmd:',
  'nfs:',
  'orbit:',
  'search-ms:',
  'shell:',
  'smb:',
  'ssh:',
  'telnet:',
  'vbscript:',
  'view-source:',
  'vnc:',
  'ws:',
  'wss:',
  'x-apple.systempreferences:',
]);

/**
 * Sorts a link that a tab can't show into a new message, a link for another app, or a refusal.
 * Web addresses are refused here: they are the tab's own to load.
 * @param url The link.
 * @returns Returns what it is.
 */
export function classifyAppLink(url: string): AppLinkKind {
  if (/^mailto:/i.test(url)) {
    return url.length <= maximumMailtoLength ? AppLinkKind.Mail : AppLinkKind.Refuse;
  }
  if (url.length > maximumLength) {
    return AppLinkKind.Refuse;
  }
  let protocol: string;
  try {
    protocol = new URL(url).protocol;
  } catch {
    return AppLinkKind.Refuse;
  }
  return scheme.test(protocol) && !refused.has(protocol) ? AppLinkKind.App : AppLinkKind.Refuse;
}
