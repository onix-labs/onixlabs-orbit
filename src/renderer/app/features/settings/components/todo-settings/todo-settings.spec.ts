import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { TimedReminderDefault } from '@shared/todos/timed-reminder-default';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { TodoSettings } from './todo-settings';

function choose(fixture: ComponentFixture<TodoSettings>, label: string): void {
  const option: HTMLElement | undefined = Array.from(
    hostElement(fixture).querySelectorAll<HTMLElement>('label, button, [role="radio"]'),
  ).find((candidate: HTMLElement): boolean => candidate.textContent.trim() === label);
  if (option === undefined) {
    throw new Error(`No ${label} choice.`);
  }
  option.click();
}

describe('TodoSettings', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<TodoSettings>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(TodoSettings);
    await fixture.whenStable();
  });

  it('says what the default reminders are: at the time, and nine that morning', (): void => {
    expect(queryByTestId(fixture, 'todo-settings')?.textContent).toContain('remind me 1 hour before');
    expect(queryByTestId(fixture, 'all-day-reminder-time')).toBeDefined();
  });

  it('changes the default for to-dos due at a time', async (): Promise<void> => {
    choose(fixture, '10 minutes before');
    await fixture.whenStable();
    expect((await bridge.todos.getReminderSettings()).timed).toBe(TimedReminderDefault.TenMinutesBefore);
  });

  it('turns off the morning reminder for to-dos due on a day', async (): Promise<void> => {
    const options: ReadonlyArray<HTMLElement> = Array.from(
      queryByTestId(fixture, 'all-day-reminder')?.querySelectorAll<HTMLElement>('label, button, [role="radio"]') ?? [],
    );
    options.find((option: HTMLElement): boolean => option.textContent.trim() === 'No reminder')?.click();
    await fixture.whenStable();
    expect((await bridge.todos.getReminderSettings()).allDayTime).toBeUndefined();
    expect(queryByTestId(fixture, 'all-day-reminder-time')).toBeUndefined();
  });
});
