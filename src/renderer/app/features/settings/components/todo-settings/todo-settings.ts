import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  PendingTasks,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Card } from '@pebble/components/card/card';
import { SegmentedControl } from '@pebble/components/segmented-control/segmented-control';
import type { SegmentedOption } from '@pebble/components/segmented-control/segmented-option';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import { allDayDueTime } from '@shared/todos/all-day-due-time';
import { isTimedReminderDefault } from '@shared/todos/is-timed-reminder-default';
import { TimedReminderDefault } from '@shared/todos/timed-reminder-default';
import type { TodoReminderSettings } from '@shared/todos/todo-reminder-settings';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

const clockPattern: RegExp = /^([01]\d|2[0-3]):[0-5]\d$/;
const morning: string = 'morning';
const none: string = 'none';

/**
 * Settings › To-dos: the reminder a new to-do gets by default. A to-do due at a time reminds at
 * that time (or ten minutes before, or not at all); one due on a day reminds that morning at a
 * chosen time (nine unless changed), or not at all. A reminder can always be changed or removed on
 * the to-do itself.
 */
@Component({
  selector: 'app-todo-settings',
  imports: [Card, SegmentedControl, TextField],
  templateUrl: './todo-settings.html',
  styleUrl: './todo-settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TodoSettings implements OnInit {
  protected readonly timeType: TextFieldType = TextFieldType.Time;
  protected readonly timedOptions: ReadonlyArray<SegmentedOption> = [
    { value: TimedReminderDefault.AtTime, label: 'At the time' },
    { value: TimedReminderDefault.TenMinutesBefore, label: '10 minutes before' },
    { value: TimedReminderDefault.None, label: 'No reminder' },
  ];
  protected readonly allDayOptions: ReadonlyArray<SegmentedOption> = [
    { value: morning, label: 'That morning' },
    { value: none, label: 'No reminder' },
  ];
  protected readonly settings: WritableSignal<TodoReminderSettings | undefined> = signal<
    TodoReminderSettings | undefined
  >(undefined);

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly pendingTasks: PendingTasks,
  ) {}

  public ngOnInit(): void {
    this.pendingTasks.run(async (): Promise<void> => {
      this.settings.set(await this.bridge.todos.getReminderSettings());
    });
  }

  protected allDayChoice(settings: TodoReminderSettings): string {
    return settings.allDayTime === undefined ? none : morning;
  }

  protected async chooseTimed(value: string): Promise<void> {
    const current: TodoReminderSettings | undefined = this.settings();
    if (current !== undefined && isTimedReminderDefault(value)) {
      await this.save({ ...current, timed: value });
    }
  }

  protected async chooseAllDay(value: string): Promise<void> {
    const current: TodoReminderSettings | undefined = this.settings();
    if (current !== undefined) {
      await this.save({ ...current, allDayTime: value === none ? undefined : (current.allDayTime ?? allDayDueTime) });
    }
  }

  protected async chooseMorningTime(value: string): Promise<void> {
    const current: TodoReminderSettings | undefined = this.settings();
    if (current !== undefined && clockPattern.test(value) && value !== current.allDayTime) {
      await this.save({ ...current, allDayTime: value });
    }
  }

  private async save(settings: TodoReminderSettings): Promise<void> {
    this.settings.set(await this.bridge.todos.updateReminderSettings(settings));
  }
}
