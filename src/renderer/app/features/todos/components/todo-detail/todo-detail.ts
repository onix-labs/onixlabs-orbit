import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Checkbox } from '@pebble/components/checkbox/checkbox';
import { Chip } from '@pebble/components/chip/chip';
import { CloseButton } from '@pebble/components/close-button/close-button';
import { Icon } from '@pebble/components/icon/icon';
import { SegmentedControl } from '@pebble/components/segmented-control/segmented-control';
import type { SegmentedOption } from '@pebble/components/segmented-control/segmented-option';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { Switch } from '@pebble/components/switch/switch';
import { TextArea } from '@pebble/components/text-area/text-area';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import { isTodoListId } from '@shared/todos/is-todo-list-id';
import { isTodoOpen } from '@shared/todos/is-todo-open';
import { localDateOf } from '@shared/todos/local-date-of';
import { RepeatFrequency } from '@shared/todos/repeat-frequency';
import type { RepeatRule } from '@shared/todos/repeat-rule';
import type { Todo } from '@shared/todos/todo';
import type { TodoChanges } from '@shared/todos/todo-changes';
import type { TodoDue } from '@shared/todos/todo-due';
import type { TodoId } from '@shared/todos/todo-id';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import { TodoPriority } from '@shared/todos/todo-priority';
import type { TodoSource } from '@shared/todos/todo-source';
import { TodoSourceKind } from '@shared/todos/todo-source-kind';
import type { TodoStep } from '@shared/todos/todo-step';
import type { TodoStepChange } from '@shared/todos/todo-step-change';
import { weekdayOf } from '@shared/todos/weekday-of';
import { debounceTime } from 'rxjs';
import * as z from 'zod';
import type { ZodSafeParseResult } from 'zod';

import type { CivilDate } from '@shared/calendar/time/civil-date';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';
import { describeRepeat } from '@shared/todos/describe-repeat';

import { RepeatBuilder } from '../../../../shared/ui/repeat-builder/repeat-builder';
import type { RepeatBuilderValue } from '../../../../shared/ui/repeat-builder/repeat-builder-value';
import { RepeatEndChoice } from '../../../../shared/ui/repeat-builder/repeat-end-choice';
import { repeatBuilderOf } from '../../utils/repeat-builder-of';
import { repeatRuleOfBuilder } from '../../utils/repeat-rule-of-builder';
import { describeSource } from '../../utils/describe-source';
import { TodoAttachments } from '../todo-attachments/todo-attachments';
import type { TodoDetailControls } from './todo-detail-controls';

/**
 * Everything about the open to-do: title, notes, due day and time (in a time zone), start day, reminder,
 * repeat (with the repeat builder events use), priority, flag, list, tags, steps and files. Text fields save shortly after typing stops;
 * choices save at once.
 */
@Component({
  selector: 'app-todo-detail',
  imports: [
    ReactiveFormsModule,
    Button,
    Checkbox,
    Chip,
    CloseButton,
    Icon,
    SegmentedControl,
    Select,
    Switch,
    TextArea,
    TextField,
    RepeatBuilder,
    TodoAttachments,
  ],
  templateUrl: './todo-detail.html',
  styleUrl: './todo-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(keydown.escape)': 'onEscape($event)',
  },
})
export class TodoDetail {
  public readonly todo: InputSignal<Todo> = input.required<Todo>();
  public readonly lists: InputSignal<ReadonlyArray<TodoListSummary>> = input.required<ReadonlyArray<TodoListSummary>>();
  public readonly changed: OutputEmitterRef<TodoChanges> = output<TodoChanges>();
  public readonly completedChange: OutputEmitterRef<boolean> = output<boolean>();
  public readonly deleted: OutputEmitterRef<void> = output();
  public readonly closed: OutputEmitterRef<void> = output();
  /** The link back to the email or page it came from was clicked. */
  public readonly sourceOpened: OutputEmitterRef<void> = output();

  protected readonly dateType: TextFieldType = TextFieldType.Date;
  protected readonly timeType: TextFieldType = TextFieldType.Time;
  protected readonly dateTimeType: TextFieldType = TextFieldType.DateTimeLocal;
  protected readonly numberType: TextFieldType = TextFieldType.Number;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly dangerButton: ButtonVariant = ButtonVariant.Danger;
  protected readonly small: ButtonSize = ButtonSize.Small;
  /** A to-do's repeat may end on a day; counting occurrences is the calendar's alone. */
  protected readonly endChoices: ReadonlyArray<RepeatEndChoice> = [RepeatEndChoice.Never, RepeatEndChoice.OnDate];
  protected readonly priorities: ReadonlyArray<SegmentedOption> = [
    { value: TodoPriority.None, label: 'None' },
    { value: TodoPriority.Low, label: 'Low' },
    { value: TodoPriority.Medium, label: 'Medium' },
    { value: TodoPriority.High, label: 'High' },
  ];
  protected readonly repeats: ReadonlyArray<SelectOption> = [
    { value: '', label: 'Does not repeat' },
    { value: RepeatFrequency.Daily, label: 'Daily' },
    { value: RepeatFrequency.Weekly, label: 'Weekly' },
    { value: RepeatFrequency.Monthly, label: 'Monthly' },
    { value: RepeatFrequency.Yearly, label: 'Yearly' },
  ];
  protected readonly timeZones: ReadonlyArray<SelectOption> = [
    { value: '', label: 'This computer’s time' },
    ...Intl.supportedValuesOf('timeZone').map((zone: string): SelectOption => ({ value: zone, label: zone })),
  ];
  protected readonly listOptions: Signal<ReadonlyArray<SelectOption>> = computed<ReadonlyArray<SelectOption>>(
    (): ReadonlyArray<SelectOption> =>
      this.lists().map((list: TodoListSummary): SelectOption => ({ value: list.id, label: list.name })),
  );
  protected readonly isDone: Signal<boolean> = computed<boolean>((): boolean => !isTodoOpen(this.todo()));
  protected readonly sourceLabel: Signal<string | undefined> = computed<string | undefined>((): string | undefined => {
    const source: TodoSource | undefined = this.todo().source;
    return source === undefined ? undefined : describeSource(source);
  });
  protected readonly sourceIcon: Signal<string> = computed<string>((): string =>
    this.todo().source?.kind === TodoSourceKind.Mail ? 'mail' : 'world',
  );
  protected readonly form: FormGroup<TodoDetailControls>;
  protected readonly repeatChoice: WritableSignal<string> = signal<string>('');
  /** The day a repeat counts from: the due day, or today without one. */
  protected readonly repeatStart: Signal<string> = computed<string>(
    (): string => this.todo().due?.date ?? localDateOf(new Date()),
  );
  protected readonly builderStart: Signal<CivilDate> = computed<CivilDate>(
    (): CivilDate => parseCivilDate(this.repeatStart()) ?? { year: 2026, month: 1, day: 1 },
  );
  protected readonly builderValue: Signal<RepeatBuilderValue | undefined> = computed<RepeatBuilderValue | undefined>(
    (): RepeatBuilderValue | undefined => {
      const rule: RepeatRule | undefined = this.todo().repeat;
      return rule === undefined ? undefined : repeatBuilderOf(rule, this.repeatStart());
    },
  );
  protected readonly repeatSentence: Signal<string> = computed<string>((): string => {
    const rule: RepeatRule | undefined = this.todo().repeat;
    return rule === undefined ? '' : describeRepeat(rule, this.repeatStart());
  });

  private shownId: TodoId | undefined = undefined;

  public constructor(formBuilder: NonNullableFormBuilder, destroyRef: DestroyRef) {
    this.form = formBuilder.group<TodoDetailControls>({
      title: formBuilder.control<string>(''),
      notes: formBuilder.control<string>(''),
      dueDate: formBuilder.control<string>(''),
      dueTime: formBuilder.control<string>(''),
      timeZone: formBuilder.control<string>(''),
      startDate: formBuilder.control<string>(''),
      reminder: formBuilder.control<string>(''),
      repeat: formBuilder.control<string>(''),
      listId: formBuilder.control<string>(''),
      newStep: formBuilder.control<string>(''),
      newTag: formBuilder.control<string>(''),
    });
    // The form is filled once per to-do: refilling it while the user types (each save brings the
    // to-do back) would undo keystrokes made in between.
    effect((): void => {
      const todo: Todo = this.todo();
      if (todo.id !== this.shownId) {
        this.shownId = todo.id;
        this.fill(todo);
      }
    });
    this.form.valueChanges.pipe(debounceTime(400), takeUntilDestroyed(destroyRef)).subscribe((): void => {
      this.save();
    });
  }

  /** Saves what is typed now, without waiting (before the pane closes). */
  public flush(): void {
    this.save();
  }

  /** Escape closes the pane, even from one of its fields (what's typed is saved on the way out). */
  protected onEscape(event: Event): void {
    if (event.defaultPrevented) {
      return;
    }
    event.preventDefault();
    this.closed.emit();
  }

  protected setPriority(value: string): void {
    const parsed: ZodSafeParseResult<TodoPriority> = z.enum(TodoPriority).safeParse(value);
    if (parsed.success && parsed.data !== this.todo().priority) {
      this.changed.emit({ priority: parsed.data });
    }
  }

  protected setFlagged(isFlagged: boolean): void {
    this.changed.emit({ isFlagged });
  }

  /** The quick choice: no repeat, or every day, week, month or year; the builder does the rest. */
  protected setRepeat(value: string): void {
    this.repeatChoice.set(value);
    this.form.controls.repeat.setValue(value, { emitEvent: false });
    const current: RepeatRule | undefined = this.todo().repeat;
    const frequency: ZodSafeParseResult<RepeatFrequency> = z.enum(RepeatFrequency).safeParse(value);
    if (!frequency.success) {
      if (current !== undefined) {
        this.changed.emit({ repeat: null });
      }
      return;
    }
    if (current?.frequency !== frequency.data) {
      this.changed.emit({
        repeat: {
          frequency: frequency.data,
          interval: current?.interval ?? 1,
          weekdays: frequency.data === RepeatFrequency.Weekly ? [weekdayOf(this.repeatStart())] : [],
          ...(current?.until === undefined ? {} : { until: current.until }),
        },
      });
    }
  }

  protected setBuilder(value: RepeatBuilderValue): void {
    const rule: RepeatRule = repeatRuleOfBuilder(value, this.repeatStart());
    this.repeatChoice.set(rule.frequency);
    this.form.controls.repeat.setValue(rule.frequency, { emitEvent: false });
    if (JSON.stringify(rule) !== JSON.stringify(this.todo().repeat ?? null)) {
      this.changed.emit({ repeat: rule });
    }
  }

  protected toggleStep(step: TodoStep, isCompleted: boolean): void {
    this.emitSteps(
      this.todo().steps.map((candidate: TodoStep): TodoStep =>
        candidate.id === step.id ? { ...candidate, isCompleted } : candidate,
      ),
    );
  }

  protected removeStep(step: TodoStep): void {
    this.emitSteps(this.todo().steps.filter((candidate: TodoStep): boolean => candidate.id !== step.id));
  }

  protected addStep(): void {
    const title: string = this.form.controls.newStep.value.trim();
    this.form.controls.newStep.setValue('', { emitEvent: false });
    if (title !== '') {
      this.changed.emit({
        steps: [...this.todo().steps.map(this.toChange), { title, isCompleted: false }],
      });
    }
  }

  protected addTag(): void {
    const tag: string = this.form.controls.newTag.value
      .trim()
      .replace(/^#/, '')
      .replace(/[\s,#]+/g, '-');
    this.form.controls.newTag.setValue('', { emitEvent: false });
    if (tag !== '' && !this.todo().tags.includes(tag)) {
      this.changed.emit({ tags: [...this.todo().tags, tag] });
    }
  }

  protected removeTag(tag: string): void {
    this.changed.emit({ tags: this.todo().tags.filter((candidate: string): boolean => candidate !== tag) });
  }

  private emitSteps(steps: ReadonlyArray<TodoStep>): void {
    this.changed.emit({ steps: steps.map(this.toChange) });
  }

  private readonly toChange: (step: TodoStep) => TodoStepChange = (step: TodoStep): TodoStepChange => ({
    id: step.id,
    title: step.title,
    isCompleted: step.isCompleted,
  });

  private fill(todo: Todo): void {
    const reminder: Date | undefined = todo.reminderAt === undefined ? undefined : new Date(todo.reminderAt);
    this.form.reset(
      {
        title: todo.title,
        notes: todo.notes,
        dueDate: todo.due?.date ?? '',
        dueTime: todo.due?.time ?? '',
        timeZone: todo.due?.timeZone ?? '',
        startDate: todo.startDate ?? '',
        reminder: reminder === undefined ? '' : `${localDateOf(reminder)}T${this.clock(reminder)}`,
        repeat: todo.repeat?.frequency ?? '',
        listId: todo.listId,
        newStep: '',
        newTag: '',
      },
      { emitEvent: false },
    );
    this.repeatChoice.set(todo.repeat?.frequency ?? '');
  }

  private save(): void {
    const changes: TodoChanges = this.changesFromForm(this.todo());
    if (Object.keys(changes).length > 0) {
      this.changed.emit(changes);
    }
  }

  private changesFromForm(todo: Todo): TodoChanges {
    const value: TodoDetailControls = this.form.controls;
    let changes: TodoChanges = {};
    const title: string = value.title.value.trim();
    if (title !== '' && title !== todo.title) {
      changes = { ...changes, title };
    }
    if (value.notes.value !== todo.notes) {
      changes = { ...changes, notes: value.notes.value };
    }
    const due: TodoDue | undefined = this.dueFromForm();
    if (JSON.stringify(due ?? null) !== JSON.stringify(todo.due === undefined ? null : this.normalise(todo.due))) {
      changes = { ...changes, due: due ?? null };
    }
    const startDate: string | undefined = /^\d{4}-\d{2}-\d{2}$/.test(value.startDate.value)
      ? value.startDate.value
      : undefined;
    if (startDate !== todo.startDate && !(startDate === undefined && value.startDate.value !== '')) {
      changes = { ...changes, startDate: startDate ?? null };
    }
    const reminderAt: string | undefined =
      value.reminder.value === '' ? undefined : this.toInstant(value.reminder.value);
    if (reminderAt !== todo.reminderAt && !(reminderAt === undefined && value.reminder.value !== '')) {
      changes = { ...changes, reminderAt: reminderAt ?? null };
    }
    if (isTodoListId(value.listId.value) && value.listId.value !== todo.listId) {
      changes = { ...changes, listId: value.listId.value };
    }
    return changes;
  }

  private dueFromForm(): TodoDue | undefined {
    const date: string = this.form.controls.dueDate.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return undefined;
    }
    const time: string | undefined = /^\d{2}:\d{2}$/.test(this.form.controls.dueTime.value)
      ? this.form.controls.dueTime.value
      : undefined;
    const timeZone: string | undefined =
      time === undefined || this.form.controls.timeZone.value === '' ? undefined : this.form.controls.timeZone.value;
    return this.normalise({ date, time, timeZone });
  }

  // Drops empty parts, so a due day compares equal however it was written.
  private normalise(due: TodoDue): TodoDue {
    if (due.time === undefined) {
      return { date: due.date };
    }
    return due.timeZone === undefined
      ? { date: due.date, time: due.time }
      : { date: due.date, time: due.time, timeZone: due.timeZone };
  }

  private toInstant(local: string): string | undefined {
    const time: number = new Date(local).getTime();
    return Number.isNaN(time) ? undefined : new Date(time).toISOString();
  }

  private clock(instant: Date): string {
    return `${String(instant.getHours()).padStart(2, '0')}:${String(instant.getMinutes()).padStart(2, '0')}`;
  }
}
