import type { FoundCalDavAddress } from './found-caldav-address';
import type { ServiceRecord } from './service-record';
import type { ServiceRecordLookup } from './service-record-lookup';

/** Providers whose CalDAV address their own help pages give. */
const knownServers: ReadonlyMap<string, string> = new Map<string, string>([
  ['fastmail.com', 'https://caldav.fastmail.com/'],
  ['fastmail.fm', 'https://caldav.fastmail.com/'],
  ['yahoo.com', 'https://caldav.calendar.yahoo.com/'],
  ['ymail.com', 'https://caldav.calendar.yahoo.com/'],
]);

const domainPattern: RegExp = /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const pathPattern: RegExp = /^path=(\/[\x21-\x7e]{0,1023})$/;

function isWithin(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

/**
 * Works out where an email address's calendars are, as RFC 6764 allows: providers Orbit knows,
 * then the domain's `_caldavs._tcp` SRV record (with its TXT `path`), then the domain itself, whose
 * `/.well-known/caldav` the calendar's discovery tries. Only encrypted (`caldavs`) records are
 * used. A host outside the email's own domain is found but must be confirmed.
 */
export class CalDavAddressFinder {
  public constructor(private readonly lookup: ServiceRecordLookup) {}

  /**
   * @param email The account's email address.
   * @returns Returns the address, or `undefined` when the email's domain isn't one.
   */
  public async find(email: string): Promise<FoundCalDavAddress | undefined> {
    const domain: string = email.slice(email.lastIndexOf('@') + 1).toLowerCase();
    if (!domainPattern.test(domain)) {
      return undefined;
    }
    const known: string | undefined = knownServers.get(domain);
    if (known !== undefined) {
      return { url: known, needsConfirming: false };
    }
    const service: string = `_caldavs._tcp.${domain}`;
    const [records, texts] = await Promise.all([this.lookup.serviceRecords(service), this.lookup.textRecords(service)]);
    const best: ServiceRecord | undefined = [...records]
      .filter((record: ServiceRecord): boolean => record.port > 0 && record.port <= 65_535)
      .sort(
        (left: ServiceRecord, right: ServiceRecord): number =>
          left.priority - right.priority || right.weight - left.weight,
      )[0];
    const host: string = best?.name.toLowerCase().replace(/\.$/, '') ?? '';
    // A target of "." says the service isn't offered (RFC 2782).
    if (best === undefined || !domainPattern.test(host)) {
      return { url: `https://${domain}/`, needsConfirming: false };
    }
    const path: string =
      texts
        .map((text: string): RegExpExecArray | null => pathPattern.exec(text))
        .find((match: RegExpExecArray | null): boolean => match !== null)?.[1] ?? '/';
    const port: string = best.port === 443 ? '' : `:${String(best.port)}`;
    const address: string = `https://${host}${port}${path}`;
    if (!URL.canParse(address)) {
      return { url: `https://${domain}/`, needsConfirming: false };
    }
    return { url: new URL(address).toString(), needsConfirming: !isWithin(host, domain) };
  }
}
