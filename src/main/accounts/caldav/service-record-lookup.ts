import type { ServiceRecord } from './service-record';

/**
 * Looks up the DNS records RFC 6764 uses to say where a domain's calendars are. Tests use a fake.
 */
export abstract class ServiceRecordLookup {
  /**
   * @param name The record's name, like `_caldavs._tcp.example.com`.
   * @returns Returns its SRV records; none when there are none or the lookup failed.
   */
  public abstract serviceRecords(name: string): Promise<ReadonlyArray<ServiceRecord>>;

  /**
   * @param name The record's name.
   * @returns Returns its TXT records, each joined into one string; none when there are none.
   */
  public abstract textRecords(name: string): Promise<ReadonlyArray<string>>;
}
