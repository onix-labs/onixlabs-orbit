import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';

/** `YYYY-MM-DD` of the day so many days from today, on this computer's clock. */
function dayFromToday(days: number): string {
  const date: Date = new Date();
  date.setDate(date.getDate() + days);
  const month: string = String(date.getMonth() + 1).padStart(2, '0');
  const day: string = String(date.getDate()).padStart(2, '0');
  return `${String(date.getFullYear())}-${month}-${day}`;
}

async function addTodo(orbit: OrbitApp, line: string, title: string): Promise<void> {
  await orbit.window.getByTestId('part-todos').click();
  await orbit.window.getByTestId('list-To-dos').click();
  const quickAdd: Locator = orbit.window.getByTestId('quick-add').locator('input');
  await quickAdd.fill(line);
  await quickAdd.press('Enter');
  await expect(orbit.window.getByTestId(`todo-${title}`)).toBeVisible();
}

async function openCalendarWithTodos(orbit: OrbitApp): Promise<void> {
  await orbit.window.getByTestId('part-calendar').click();
  await expect(orbit.window.getByTestId('calendar')).toBeVisible();
  const toggle: Locator = orbit.window.getByTestId('toggle-todos');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
}

/**
 * Drags a to-do on the calendar onto a target, at a point inside it. Playwright's dragTo waits on
 * Electron forever, so the drag's events are sent from the page itself, with a real DataTransfer,
 * as a drag would send them.
 */
async function dragTodo(orbit: OrbitApp, title: string, target: string, fractionDown: number): Promise<void> {
  const isOver: boolean = await orbit.window.evaluate(
    ([name, testId, down]: readonly [string, string, number]): boolean => {
      const source: Element | undefined = [...document.querySelectorAll('app-todo-chip')].find(
        (chip: Element): boolean => chip.textContent.includes(name),
      );
      const destination: Element | null = document.querySelector(`[data-testid="${testId}"]`);
      if (source === undefined || destination === null) {
        return false;
      }
      const box: DOMRect = destination.getBoundingClientRect();
      const data: DataTransfer = new DataTransfer();
      const send: (element: Element, type: string) => void = (element: Element, type: string): void => {
        element.dispatchEvent(
          new DragEvent(type, {
            bubbles: true,
            cancelable: true,
            dataTransfer: data,
            clientX: box.left + box.width / 2,
            clientY: box.top + box.height * down,
          }),
        );
      };
      send(source, 'dragstart');
      send(destination, 'dragover');
      const over: boolean = data.types.includes('application/x-orbit-todo');
      send(destination, 'drop');
      return over;
    },
    [title, target, fractionDown] as const,
  );
  expect(isOver).toBe(true);
}

test('shows a to-do due tomorrow on tomorrow, and ticking it there completes it in To-dos', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await addTodo(orbit, 'Send invoice tomorrow', 'Send invoice');
    await openCalendarWithTodos(orbit);
    await orbit.window.keyboard.press('d');
    await orbit.window.keyboard.press('ArrowRight');
    await expect(orbit.window.getByTestId(`column-${dayFromToday(1)}`)).toBeVisible();
    const tomorrow: Locator = orbit.window.getByTestId('all-day-row');
    await expect(tomorrow).toContainText('Send invoice');

    await tomorrow.getByRole('checkbox', { name: 'Complete Send invoice' }).click();
    await expect(orbit.window.getByTestId('time-grid')).not.toContainText('Send invoice');

    await orbit.window.getByTestId('part-todos').click();
    await orbit.window.getByTestId('list-To-dos').click();
    await expect(orbit.window.getByTestId('todo-Send invoice')).toHaveCount(0);
    await expect(orbit.window.getByTestId('toggle-done')).toContainText('Completed (1)');
  } finally {
    await orbit.dispose();
  }
});

test('moves a to-do to another day, or to a time, by dragging it on the calendar', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await addTodo(orbit, 'Pay rent tomorrow', 'Pay rent');
    await openCalendarWithTodos(orbit);

    // In the month, onto the day after tomorrow.
    await orbit.window.keyboard.press('m');
    await expect(orbit.window.getByTestId(`month-day-${dayFromToday(1)}`)).toContainText('Pay rent');
    await dragTodo(orbit, 'Pay rent', `month-day-${dayFromToday(2)}`, 0.5);
    await expect(orbit.window.getByTestId(`month-day-${dayFromToday(2)}`)).toContainText('Pay rent');
    await expect(orbit.window.getByTestId(`month-day-${dayFromToday(1)}`)).not.toContainText('Pay rent');

    // To-dos has it on the new day: the calendar reads it back from there when shown again.
    await orbit.window.getByTestId('part-todos').click();
    await orbit.window.getByTestId('part-calendar').click();
    await expect(orbit.window.getByTestId(`month-day-${dayFromToday(2)}`)).toContainText('Pay rent');

    // In the day view, from the all-day row to half past ten.
    await orbit.window.keyboard.press('t');
    await orbit.window.keyboard.press('d');
    await orbit.window.keyboard.press('ArrowRight');
    await orbit.window.keyboard.press('ArrowRight');
    await expect(orbit.window.getByTestId('all-day-row')).toContainText('Pay rent');
    await dragTodo(orbit, 'Pay rent', `column-${dayFromToday(2)}`, (10.5 * 60 + 2) / 1440);
    const timed: Locator = orbit.window.getByTestId(`column-${dayFromToday(2)}`).locator('app-todo-chip');
    await expect(timed).toContainText('Pay rent');
    await expect(timed).toHaveAttribute('title', /^To-do at 10:30/);
  } finally {
    await orbit.dispose();
  }
});
