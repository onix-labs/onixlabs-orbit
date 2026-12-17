import { randomBytes } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Account } from '@shared/accounts/account';
import type { OrbitEvent } from '@shared/events/orbit-event';

import { createStagedEventFileId } from '../attachments/create-staged-event-file-id';
import { EventFileStaging } from '../attachments/event-file-staging';
import { CalendarAccounts } from '../calendar-accounts';
import { CalendarService } from '../calendar-service';
import { CategoryListStore } from '../categories/category-list-store';
import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { orbitMigrations } from '../../storage/migrations/orbit-migrations';
import { calendarMigrations } from '../storage/calendar-migrations';
import { CalendarSettingsStore } from '../storage/calendar-settings-store';
import { CalendarStore } from '../storage/calendar-store';
import { EventStore } from '../storage/event-store';
import { NoticeStore } from '../storage/notice-store';
import { OutboxStore } from '../storage/outbox-store';
import { UnsentStore } from '../storage/unsent-store';
import { IdSource } from '../support/id-source';
import { FakeAccountDirectory } from './fake-account-directory';
import { ManualClock } from './manual-clock';

/**
 * A calendar service over a fresh in-memory database, with what it did recorded for the test.
 */
export class CalendarTestBed {
  public readonly database: InProcessDatabase = new InProcessDatabase();
  public readonly calendars: CalendarStore = new CalendarStore(this.database);
  public readonly events: EventStore = new EventStore(this.database);
  public readonly outbox: OutboxStore = new OutboxStore(this.database);
  public readonly unsent: UnsentStore = new UnsentStore(this.database);
  public readonly notices: NoticeStore = new NoticeStore(this.database);
  public readonly settings: CalendarSettingsStore = new CalendarSettingsStore(this.database);
  public readonly categories: CategoryListStore = new CategoryListStore(this.database);
  public readonly ids: IdSource = new IdSource();
  public readonly clock: ManualClock = new ManualClock(Date.parse('2026-11-20T09:00:00Z'));
  /** Files added to events, kept in a folder of the test's own that is made only when used. */
  public readonly files: EventFileStaging = new EventFileStaging(
    join(tmpdir(), `orbit-event-files-${randomBytes(8).toString('hex')}`),
    createStagedEventFileId,
    (): number => this.clock.now(),
  );
  public readonly changes: Array<string> = [];
  public readonly posted: Array<OrbitEvent> = [];
  public syncRequests: number = 0;
  public readonly directory: FakeAccountDirectory;
  public readonly accounts: CalendarAccounts;
  public readonly service: CalendarService;

  public constructor(accounts: ReadonlyArray<Account> = [], withDirectory: boolean = true) {
    this.directory = new FakeAccountDirectory(accounts);
    this.accounts = new CalendarAccounts(withDirectory ? this.directory : undefined);
    this.service = new CalendarService({
      calendars: this.calendars,
      events: this.events,
      outbox: this.outbox,
      unsent: this.unsent,
      files: this.files,
      settings: this.settings,
      categories: this.categories,
      notices: this.notices,
      accounts: this.accounts,
      ids: this.ids,
      clock: this.clock,
      requestSync: (): void => {
        this.syncRequests++;
      },
      changed: (reason: string): void => {
        this.changes.push(reason);
      },
    });
  }

  public async start(): Promise<this> {
    await new Migrator(this.database, [...orbitMigrations, ...calendarMigrations]).migrate();
    await this.settings.save({ ...this.settings.settings, timeZone: 'Europe/London' });
    return this;
  }
}
