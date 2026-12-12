import { describe, expect, it } from 'vitest';

import { CalDavAddressFinder } from './caldav-address-finder';
import type { FoundCalDavAddress } from './found-caldav-address';
import type { ServiceRecord } from './service-record';
import { ServiceRecordLookup } from './service-record-lookup';

class ScriptedRecords extends ServiceRecordLookup {
  public readonly asked: Array<string> = [];

  public constructor(
    private readonly services: ReadonlyArray<ServiceRecord>,
    private readonly texts: ReadonlyArray<string> = [],
  ) {
    super();
  }

  public async serviceRecords(name: string): Promise<ReadonlyArray<ServiceRecord>> {
    this.asked.push(name);
    return Promise.resolve(this.services);
  }

  public async textRecords(): Promise<ReadonlyArray<string>> {
    return Promise.resolve(this.texts);
  }
}

describe('CalDavAddressFinder', (): void => {
  it('knows the providers whose help gives their address, without asking DNS', async (): Promise<void> => {
    const records: ScriptedRecords = new ScriptedRecords([]);

    const found: FoundCalDavAddress | undefined = await new CalDavAddressFinder(records).find('ada@Fastmail.com');

    expect(found).toEqual({ url: 'https://caldav.fastmail.com/', needsConfirming: false });
    expect(records.asked).toEqual([]);
  });

  it('follows the domain’s encrypted CalDAV service record and its path (RFC 6764)', async (): Promise<void> => {
    const records: ScriptedRecords = new ScriptedRecords(
      [
        { name: 'backup.example.com', port: 443, priority: 20, weight: 0 },
        { name: 'dav.example.com', port: 8443, priority: 10, weight: 0 },
      ],
      ['path=/caldav/'],
    );

    const found: FoundCalDavAddress | undefined = await new CalDavAddressFinder(records).find('ada@example.com');

    expect(records.asked).toEqual(['_caldavs._tcp.example.com']);
    expect(found).toEqual({ url: 'https://dav.example.com:8443/caldav/', needsConfirming: false });
  });

  it('asks the user to confirm a service record that names a host outside the email’s domain', async (): Promise<void> => {
    const found: FoundCalDavAddress | undefined = await new CalDavAddressFinder(
      new ScriptedRecords([{ name: 'calendars.hosting.example', port: 443, priority: 0, weight: 0 }]),
    ).find('ada@example.com');

    expect(found).toEqual({ url: 'https://calendars.hosting.example/', needsConfirming: true });
  });

  it('tries the domain itself, whose well-known address discovery follows, when DNS says nothing', async (): Promise<void> => {
    const finder: CalDavAddressFinder = new CalDavAddressFinder(new ScriptedRecords([]));

    expect(await finder.find('ada@example.com')).toEqual({ url: 'https://example.com/', needsConfirming: false });
    expect(await finder.find('ada@[127.0.0.1]')).toBeUndefined();
  });
});
