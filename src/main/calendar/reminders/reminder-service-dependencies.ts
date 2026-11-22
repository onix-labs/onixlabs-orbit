import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { OrbitEvent } from '@shared/events/orbit-event';

import type { AppLogger } from '../../logging/app-logger';
import type { NoticeStore } from '../storage/notice-store';
import type { Clock } from '../support/clock';
import type { TaskScheduler } from '../support/task-scheduler';
import type { ReminderNotifier } from './reminder-notifier';

/**
 * What {@link ReminderService} is built from.
 */
export interface ReminderServiceDependencies {
  readonly occurrences: (start: number, end: number) => Promise<ReadonlyArray<CalendarOccurrence>>;
  readonly viewTimeZone: () => string;
  readonly notices: NoticeStore;
  readonly notifier: ReminderNotifier;
  readonly clock: Clock;
  readonly scheduler: TaskScheduler;
  readonly logger: AppLogger;
  readonly post: (event: OrbitEvent) => void;
  /** Tells windows the list of reminders changed. */
  readonly changed?: (() => void) | undefined;
}
