import { ConnectionSecurity } from './connection-security';
import type { MailServerSettings } from './mail-server-settings';

/** How a provider names the user to its servers: the whole address, or the part before the @. */
type UsernameStyle = 'address' | 'local';

/** A provider's servers, as its own help pages give them. */
interface KnownServers {
  readonly imap: string;
  readonly smtp: string;
  readonly smtpSecurity: ConnectionSecurity;
  readonly imapUsername: UsernameStyle;
}

const icloud: KnownServers = {
  imap: 'imap.mail.me.com',
  smtp: 'smtp.mail.me.com',
  smtpSecurity: ConnectionSecurity.StartTls,
  imapUsername: 'local',
};
const fastmail: KnownServers = {
  imap: 'imap.fastmail.com',
  smtp: 'smtp.fastmail.com',
  smtpSecurity: ConnectionSecurity.Tls,
  imapUsername: 'address',
};
const yahoo: KnownServers = {
  imap: 'imap.mail.yahoo.com',
  smtp: 'smtp.mail.yahoo.com',
  smtpSecurity: ConnectionSecurity.Tls,
  imapUsername: 'address',
};

const knownDomains: ReadonlyMap<string, KnownServers> = new Map<string, KnownServers>([
  ['icloud.com', icloud],
  ['me.com', icloud],
  ['mac.com', icloud],
  ['fastmail.com', fastmail],
  ['fastmail.fm', fastmail],
  ['yahoo.com', yahoo],
  ['yahoo.co.uk', yahoo],
  ['ymail.com', yahoo],
  [
    'aol.com',
    { imap: 'imap.aol.com', smtp: 'smtp.aol.com', smtpSecurity: ConnectionSecurity.Tls, imapUsername: 'address' },
  ],
  [
    'gmx.com',
    { imap: 'imap.gmx.com', smtp: 'mail.gmx.com', smtpSecurity: ConnectionSecurity.StartTls, imapUsername: 'address' },
  ],
  [
    'gmx.net',
    { imap: 'imap.gmx.net', smtp: 'mail.gmx.net', smtpSecurity: ConnectionSecurity.StartTls, imapUsername: 'address' },
  ],
  [
    'zoho.com',
    { imap: 'imap.zoho.com', smtp: 'smtp.zoho.com', smtpSecurity: ConnectionSecurity.Tls, imapUsername: 'address' },
  ],
]);

/**
 * The servers for an email address: a provider's own where Orbit knows them, otherwise the usual
 * names (`imap.` and `smtp.` before the domain) for the user to check. Always encrypted.
 * @param email The address.
 * @returns Returns the settings, and whether they are known rather than guessed.
 */
export function guessMailServers(email: string): { readonly settings: MailServerSettings; readonly isKnown: boolean } {
  const at: number = email.lastIndexOf('@');
  const domain: string = email
    .slice(at + 1)
    .trim()
    .toLowerCase();
  const local: string = email.slice(0, Math.max(0, at)).trim();
  const known: KnownServers | undefined = knownDomains.get(domain);
  const servers: KnownServers = known ?? {
    imap: `imap.${domain}`,
    smtp: `smtp.${domain}`,
    smtpSecurity: ConnectionSecurity.StartTls,
    imapUsername: 'address',
  };
  return {
    isKnown: known !== undefined,
    settings: {
      imap: { host: servers.imap, port: 993, security: ConnectionSecurity.Tls },
      smtp: {
        host: servers.smtp,
        port: servers.smtpSecurity === ConnectionSecurity.Tls ? 465 : 587,
        security: servers.smtpSecurity,
      },
      imapUsername: servers.imapUsername === 'local' ? local : email.trim(),
      smtpUsername: email.trim(),
      allowsUnencrypted: false,
    },
  };
}
