import type { SrvRecord } from 'node:dns';
import { resolveSrv, resolveTxt } from 'node:dns/promises';

import type { ServiceRecord } from './service-record';
import { ServiceRecordLookup } from './service-record-lookup';

/**
 * {@link ServiceRecordLookup} through the computer's own DNS resolver. A failed lookup (no such
 * record, no network) finds nothing rather than failing.
 */
export class DnsServiceRecordLookup extends ServiceRecordLookup {
  public async serviceRecords(name: string): Promise<ReadonlyArray<ServiceRecord>> {
    try {
      const records: ReadonlyArray<SrvRecord> = await resolveSrv(name);
      return records.map((record: SrvRecord): ServiceRecord => ({
        name: record.name,
        port: record.port,
        priority: record.priority,
        weight: record.weight,
      }));
    } catch {
      return [];
    }
  }

  public async textRecords(name: string): Promise<ReadonlyArray<string>> {
    try {
      const records: ReadonlyArray<ReadonlyArray<string>> = await resolveTxt(name);
      return records.map((chunks: ReadonlyArray<string>): string => chunks.join(''));
    } catch {
      return [];
    }
  }
}
