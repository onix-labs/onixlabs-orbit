import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { RepeatFrequency } from '@shared/todos/repeat-frequency';
import type { Todo } from '@shared/todos/todo';
import type { TodoChanges } from '@shared/todos/todo-changes';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import type { TodoStepChange } from '@shared/todos/todo-step-change';
import { TodoSourceKind } from '@shared/todos/todo-source-kind';
import { todoSourceSchema } from '@shared/todos/todo-source-schema';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MonthlyRepeat } from '../../../../shared/ui/repeat-builder/monthly-repeat';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { PreviewTodos } from '../../../../core/platform/preview-todos';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { TodoDetail } from './todo-detail';

function field(fixture: ComponentFixture<TodoDetail>, testId: string): HTMLInputElement {
  const input: HTMLInputElement | HTMLTextAreaElement | null | undefined = queryByTestId(
    fixture,
    testId,
  )?.querySelector('input, textarea');
  if (!(input instanceof HTMLInputElement)) {
    throw new Error(`${testId} is missing.`);
  }
  return input;
}

describe('TodoDetail', (): void => {
  let fixture: ComponentFixture<TodoDetail>;
  let todo: Todo;
  let lists: ReadonlyArray<TodoListSummary>;
  let changes: Array<TodoChanges>;

  beforeEach(async (): Promise<void> => {
    const preview: PreviewTodos = new PreviewTodos();
    lists = (await preview.getOverview()).lists;
    const found: Todo | undefined = (await preview.listTodos({ search: 'passport' }))[0];
    if (found === undefined) {
      throw new Error('The sample to-do is missing.');
    }
    todo = found;
    changes = [];
    // The pane's files come from the bridge.
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: new PreviewOrbitBridge() }] });
    fixture = TestBed.createComponent(TodoDetail);
    fixture.componentRef.setInput('todo', todo);
    fixture.componentRef.setInput('lists', lists);
    fixture.componentInstance.changed.subscribe((change: TodoChanges): void => {
      changes.push(change);
    });
    await fixture.whenStable();
  });

  afterEach((): void => {
    vi.useRealTimers();
  });

  it('fills the form from the to-do', (): void => {
    expect(field(fixture, 'detail-title').value).toBe('Renew passport');
    expect(field(fixture, 'detail-due-date').value).toBe(todo.due?.date);
    expect(queryByTestId(fixture, 'detail-steps')?.textContent).toContain('Fill in the form');
  });

  it('shows no link back for a to-do typed in', (): void => {
    expect(queryByTestId(fixture, 'todo-source')).toBeUndefined();
  });

  it('shows the email a to-do came from as a link that opens it', async (): Promise<void> => {
    const opened: Array<void> = [];
    fixture.componentInstance.sourceOpened.subscribe((): void => {
      opened.push(undefined);
    });
    fixture.componentRef.setInput('todo', {
      ...todo,
      source: todoSourceSchema.parse({
        kind: TodoSourceKind.Mail,
        accountId: 'account-pretend',
        messageId: 'pretend-1',
        subject: 'Dinner on Saturday?',
        from: 'lena@example.com',
        receivedAt: '2026-11-20T09:00:00.000Z',
      }),
    });
    await fixture.whenStable();

    const link: HTMLElement | undefined = queryByTestId(fixture, 'todo-source');
    expect(link?.textContent).toContain('Email from lena@example.com: Dinner on Saturday?');
    link?.click();

    expect(opened).toHaveLength(1);
    expect(changes).toEqual([]);
  });

  it('saves a new title and time shortly after typing stops', (): void => {
    vi.useFakeTimers();
    const title: HTMLInputElement = field(fixture, 'detail-title');
    title.value = 'Renew both passports';
    title.dispatchEvent(new Event('input'));
    const time: HTMLInputElement = field(fixture, 'detail-due-time');
    time.value = '09:30';
    time.dispatchEvent(new Event('input'));
    expect(changes).toEqual([]);
    vi.advanceTimersByTime(450);
    expect(changes).toEqual([{ title: 'Renew both passports', due: { date: todo.due?.date, time: '09:30' } }]);
  });

  it('clears the due day', (): void => {
    const date: HTMLInputElement = field(fixture, 'detail-due-date');
    date.value = '';
    date.dispatchEvent(new Event('input'));
    fixture.componentInstance.flush();
    expect(changes).toEqual([{ due: null }]);
  });

  it('sets and clears a start day', (): void => {
    const start: HTMLInputElement = field(fixture, 'detail-start-date');
    start.value = '2026-12-01';
    start.dispatchEvent(new Event('input'));
    fixture.componentInstance.flush();
    expect(changes).toEqual([{ startDate: '2026-12-01' }]);

    fixture.componentRef.setInput('todo', { ...todo, startDate: '2026-12-01' });
    start.value = '';
    start.dispatchEvent(new Event('input'));
    fixture.componentInstance.flush();
    expect(changes.at(-1)).toEqual({ startDate: null });
  });

  it('repeats on the first Monday of the month until a day, with the calendar’s builder', async (): Promise<void> => {
    fixture.componentRef.setInput('todo', {
      ...todo,
      due: { date: '2026-12-07' },
      repeat: { frequency: RepeatFrequency.Monthly, interval: 1, weekdays: [] },
    });
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'repeat-sentence')?.textContent).toContain('Every month');

    const monthly: HTMLSelectElement | null | undefined = queryByTestId(fixture, 'repeat-monthly')?.querySelector(
      'select',
    );
    if (monthly === null || monthly === undefined) {
      throw new Error('The month pattern is missing.');
    }
    monthly.value = MonthlyRepeat.WeekdayOfMonth;
    monthly.dispatchEvent(new Event('change'));

    expect(changes.at(-1)).toEqual({
      repeat: { frequency: RepeatFrequency.Monthly, interval: 1, weekdays: [], weekOfMonth: 1 },
    });
  });

  it('turns a repeat on and off with the quick choice', (): void => {
    const repeat: HTMLSelectElement | null | undefined = queryByTestId(fixture, 'detail-repeat')?.querySelector(
      'select',
    );
    if (repeat === null || repeat === undefined) {
      throw new Error('The repeat choice is missing.');
    }
    repeat.value = RepeatFrequency.Daily;
    repeat.dispatchEvent(new Event('change'));
    expect(changes.at(-1)).toEqual({ repeat: { frequency: RepeatFrequency.Daily, interval: 1, weekdays: [] } });
  });

  it('adds a step and a tag, and ticks a step, at once', (): void => {
    const step: HTMLInputElement = field(fixture, 'detail-new-step');
    step.value = 'Pay the fee';
    step.dispatchEvent(new Event('input'));
    step.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    const tag: HTMLInputElement = field(fixture, 'detail-new-tag');
    tag.value = '#travel';
    tag.dispatchEvent(new Event('input'));
    tag.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(changes[0]?.steps?.map((item: TodoStepChange): string => item.title)).toEqual([
      'Get photos',
      'Fill in the form',
      'Post it',
      'Pay the fee',
    ]);
    expect(changes[1]).toEqual({ tags: ['travel'] });
  });

  it('closes on Escape, even from one of its fields', (): void => {
    let closings: number = 0;
    fixture.componentInstance.closed.subscribe((): void => {
      closings++;
    });
    const step: HTMLInputElement = field(fixture, 'detail-new-step');
    const escape: KeyboardEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    step.dispatchEvent(escape);
    expect(closings).toBe(1);
    expect(escape.defaultPrevented).toBe(true);
  });

  it('flags and completes through its controls', (): void => {
    const completions: Array<boolean> = [];
    fixture.componentInstance.completedChange.subscribe((isDone: boolean): void => {
      completions.push(isDone);
    });
    queryByTestId(fixture, 'detail-flag')?.querySelector('input')?.click();
    queryByTestId(fixture, 'detail-complete')?.querySelector('input')?.click();
    expect(changes).toEqual([{ isFlagged: false }]);
    expect(completions).toEqual([true]);
  });
});
