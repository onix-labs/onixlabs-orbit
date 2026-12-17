import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { AccountProvider } from '@shared/accounts/account-provider';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { calendarChangedContract } from '@shared/ipc/contracts/calendar-changed-contract';
import type { OrbitEvent } from '@shared/events/orbit-event';
import { app, BrowserWindow, powerMonitor } from 'electron';

import type { AccountId } from '@shared/accounts/account-id';

import type { AccountDirectory } from '../accounts/account-directory';
import { ElectronAttachmentViewer } from '../files/electron-attachment-viewer';
import { ShellFileOpener } from '../files/shell-file-opener';
import { XattrFileQuarantine } from '../security/xattr-file-quarantine';
import { ElectronSaveLocationPicker } from '../mail/attachments/electron-save-location-picker';
import { ElectronAttachmentChooser } from '../notes/attachments/electron-attachment-chooser';
import { CalendarAttachmentHandlers } from './attachments/calendar-attachment-handlers';
import { createStagedEventFileId } from './attachments/create-staged-event-file-id';
import { EventFileStaging } from './attachments/event-file-staging';
import { EventAttachmentOpener } from './attachments/event-attachment-opener';
import { iCloudEndpointFor } from '../accounts/icloud/icloud-endpoint-for';
import type { FeatureContext } from '../app/feature-context';
import { FeatureModule } from '../app/feature-module';
import { ExternalUrlPolicy } from '../security/external-url-policy';
import { ShellExternalOpener } from '../security/shell-external-opener';
import type { Migration } from '../storage/migration';
import { CalendarActions } from './actions/calendar-actions';
import { CalendarAccounts } from './calendar-accounts';
import { CalendarService } from './calendar-service';
import { FetchHttpClient } from './http/fetch-http-client';
import { RetryingHttpClient } from './http/retrying-http-client';
import { sleep } from '../net/sleep';
import type { HttpClient } from './http/http-client';
import { CalendarHandlers } from './ipc/calendar-handlers';
import { CalendarMeetingHandlers } from './meetings/calendar-meeting-handlers';
import { CalendarMeetings } from './meetings/calendar-meetings';
import { MeetingScheduler } from './meetings/meeting-scheduler';
import { CalendarPrintHandlers } from './printing/calendar-print-handlers';
import { ElectronCalendarPdfFiles } from './printing/electron-calendar-pdf-files';
import { ElectronCalendarPrinter } from './printing/electron-calendar-printer';
import { CalDavCalendarProvider } from './providers/caldav/caldav-calendar-provider';
import { ICloudServerSource } from './providers/caldav/icloud-server-source';
import { StoredCalDavServerSource } from './providers/caldav/stored-caldav-server-source';
import { CalDavServerSettingsStore } from '../accounts/caldav/caldav-server-settings-store';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { CalendarProvider } from './providers/calendar-provider';
import { GoogleCalendarProvider } from './providers/google/google-calendar-provider';
import { GraphCalendarProvider } from './providers/graph/graph-calendar-provider';
import { SubscriptionFeed } from './providers/subscription/subscription-feed';
import { ElectronReminderNotifier } from './reminders/electron-reminder-notifier';
import { ReminderService } from './reminders/reminder-service';
import { CategoryListStore } from './categories/category-list-store';
import { CalendarSettingsStore } from './storage/calendar-settings-store';
import { calendarMigrations } from './storage/calendar-migrations';
import { CalendarStore } from './storage/calendar-store';
import { EventStore } from './storage/event-store';
import { NoticeStore } from './storage/notice-store';
import { OutboxStore } from './storage/outbox-store';
import { FetchedRangeStore } from './storage/fetched-range-store';
import { UnsentStore } from './storage/unsent-store';
import { IdSource } from './support/id-source';
import { SystemClock } from './support/system-clock';
import { TimerTaskScheduler } from './support/timer-task-scheduler';
import { CalendarSync } from './sync/calendar-sync';
import { CalendarTodoHandlers } from './todos/calendar-todo-handlers';
import { CalendarTodos } from './todos/calendar-todos';

/**
 * The calendar part: Orbit's own calendars, Microsoft, Google and iCloud calendars through mail's
 * accounts, subscriptions, reminders, and the calendar's messages and actions.
 */
export class CalendarModule extends FeatureModule {
  public readonly name: string = 'calendar';
  public readonly migrations: ReadonlyArray<Migration> = calendarMigrations;

  private sync: CalendarSync | undefined = undefined;
  private reminders: ReminderService | undefined = undefined;
  private stopWatching: (() => void) | undefined = undefined;

  public async start(context: FeatureContext): Promise<void> {
    const directory: AccountDirectory | undefined = this.directoryOf(context);
    const accounts: CalendarAccounts = new CalendarAccounts(directory);
    const calendars: CalendarStore = new CalendarStore(context.database);
    const events: EventStore = new EventStore(context.database);
    const outbox: OutboxStore = new OutboxStore(context.database);
    const unsent: UnsentStore = new UnsentStore(context.database);
    const notices: NoticeStore = new NoticeStore(context.database);
    const settings: CalendarSettingsStore = new CalendarSettingsStore(context.database);
    const categories: CategoryListStore = new CategoryListStore(context.database);
    await settings.load();
    const ids: IdSource = new IdSource();
    const clock: SystemClock = new SystemClock();
    const scheduler: TimerTaskScheduler = new TimerTaskScheduler();
    const http: HttpClient = new RetryingHttpClient(new FetchHttpClient(), sleep, (): number => Date.now());
    const post: (event: OrbitEvent) => void = (event: OrbitEvent): void => {
      context.orbitEvents.post(event);
    };
    const files: EventFileStaging = new EventFileStaging(
      join(context.userDataPath, 'calendar-files'),
      createStagedEventFileId,
      (): number => Date.now(),
    );

    const service: CalendarService = new CalendarService({
      calendars,
      events,
      outbox,
      unsent,
      files,
      settings,
      categories,
      notices,
      accounts,
      ids,
      clock,
      requestSync: (): void => {
        sync.requestSoon();
      },
      changed: (reason: string): void => {
        reminders.invalidate();
        context.events.publish(calendarChangedContract, { reason });
      },
    });
    const zone: () => string = (): string => service.viewTimeZone();
    const providers: Map<AccountProvider, CalendarProvider> = new Map<AccountProvider, CalendarProvider>();
    if (directory !== undefined) {
      providers.set(AccountProvider.Microsoft, new GraphCalendarProvider(http, directory, zone));
      providers.set(
        AccountProvider.Google,
        new GoogleCalendarProvider(http, directory, zone, sleep, (): number => Date.now()),
      );
      providers.set(
        AccountProvider.ICloud,
        new CalDavCalendarProvider(
          http,
          directory,
          ids,
          zone,
          new ICloudServerSource(iCloudEndpointFor(context.appInfo.isPackaged, process.env['ORBIT_ICLOUD_CALDAV_URL'])),
        ),
      );
      providers.set(
        AccountProvider.CalDav,
        new CalDavCalendarProvider(
          http,
          directory,
          ids,
          zone,
          new StoredCalDavServerSource(new CalDavServerSettingsStore(context.database)),
          CalendarSourceKind.CalDav,
        ),
      );
    }
    const sync: CalendarSync = new CalendarSync({
      calendars,
      events,
      outbox,
      unsent,
      files,
      fetchedRanges: new FetchedRangeStore(context.database),
      categories,
      notices,
      accounts,
      providers,
      subscriptions: new SubscriptionFeed(http, zone),
      ids,
      clock,
      scheduler,
      random: Math.random,
      logger: context.logger,
      changed: (reason: string): void => {
        reminders.invalidate();
        context.events.publish(calendarChangedContract, { reason });
      },
      post,
    });
    const reminders: ReminderService = new ReminderService({
      occurrences: async (start: number, end: number): Promise<ReadonlyArray<CalendarOccurrence>> =>
        service.listOccurrences(start, end, true),
      viewTimeZone: zone,
      notices,
      notifier: new ElectronReminderNotifier(
        (): void => {
          this.showCalendar(context);
        },
        new ExternalUrlPolicy(),
        new ShellExternalOpener(),
      ),
      clock,
      scheduler,
      logger: context.logger,
      post,
      changed: (): void => {
        context.events.publish(calendarChangedContract, { reason: 'reminders' });
      },
    });
    await service.ensureLocalCalendar();
    // A new account's calendars show without waiting for the next sync, and a removed account's go.
    directory?.onAccountsChanged((): void => {
      sync.requestSoon();
    });
    directory?.onAccountRemoved(async (accountId: AccountId): Promise<void> => {
      await sync.forgetAccount(accountId);
    });
    const meetings: CalendarMeetings = new CalendarMeetings(context.actions, events, calendars, accounts, clock);
    new CalendarHandlers(service, sync, reminders, clock, meetings).register(context.ipc);
    new CalendarAttachmentHandlers(
      sync,
      new EventAttachmentOpener(
        sync,
        new ElectronAttachmentViewer(),
        new ShellFileOpener(),
        new XattrFileQuarantine(process.platform, context.logger),
        async (path: string, data: Uint8Array): Promise<void> => {
          await writeFile(path, data, { mode: 0o600 });
        },
      ),
      files,
      new ElectronAttachmentChooser(),
      new ElectronSaveLocationPicker((): string => app.getPath('downloads')),
    ).register(context.ipc);
    try {
      await sync.sweepFiles();
    } catch (error: unknown) {
      context.logger.warn('calendar', 'Could not tidy the files waiting for Outlook events.', error);
    }
    new CalendarMeetingHandlers(meetings, new MeetingScheduler(service, accounts, providers, clock)).register(
      context.ipc,
    );
    new CalendarPrintHandlers(new ElectronCalendarPrinter(), new ElectronCalendarPdfFiles()).register(context.ipc);
    new CalendarActions(service).register(context.actions);
    new CalendarTodoHandlers(new CalendarTodos(context.actions)).register(context.ipc);
    this.sync = sync;
    this.reminders = reminders;
    // Neither waits: the window opens while the first sync and reminder check run in the background.
    sync.start();
    reminders.start();
    this.stopWatching = this.watchForReturn(sync);
  }

  public override async stop(): Promise<void> {
    this.stopWatching?.();
    this.sync?.stop();
    this.reminders?.stop();
    await Promise.resolve();
  }

  /**
   * Checks the calendars again when the computer wakes (what changed while it slept), and when an
   * Orbit window comes to the front after a while, so the first look is never stale.
   * @returns Returns a function that stops watching.
   */
  private watchForReturn(sync: CalendarSync): () => void {
    const onResume: () => void = (): void => {
      sync.wake();
      // What came due while the computer slept is summed up at once, not on the next tick.
      void this.reminders?.check();
    };
    const onFocus: () => void = (): void => {
      sync.windowFocused();
    };
    powerMonitor.on('resume', onResume);
    app.on('browser-window-focus', onFocus);
    return (): void => {
      powerMonitor.off('resume', onResume);
      app.off('browser-window-focus', onFocus);
    };
  }

  private directoryOf(context: FeatureContext): AccountDirectory | undefined {
    try {
      return context.accounts.get();
    } catch {
      context.logger.info(
        'calendar',
        "No account directory was provided (mail starts first and provides it); only Orbit's own and subscribed calendars are available.",
      );
      return undefined;
    }
  }

  private showCalendar(context: FeatureContext): void {
    const window: BrowserWindow | undefined = BrowserWindow.getAllWindows()[0];
    if (window === undefined) {
      void context.windows.open('calendar');
      return;
    }
    window.show();
    window.focus();
  }
}
