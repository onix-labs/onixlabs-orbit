import { expect, type Locator, type Page, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';

// Planning to-dos: the Overdue list and Today's overdue group, tags in the sidebar, start dates and
// Anytime, month-pattern repeats with an end, and dragging a to-do onto the sidebar (a list, Today
// or Tomorrow).

async function openList(window: Page, name: string): Promise<void> {
  await window.getByTestId('part-todos').click();
  await window.getByTestId(`list-${name}`).click();
  await expect(window.getByTestId('todo-heading')).toHaveText(name);
}

async function quickAdd(window: Page, text: string): Promise<void> {
  const input: Locator = window.getByTestId('quick-add').locator('input');
  await input.fill(text);
  await input.press('Enter');
  await expect(input).toHaveValue('');
}

function localDate(offsetDays: number): string {
  const date: Date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const month: string = String(date.getMonth() + 1).padStart(2, '0');
  const day: string = String(date.getDate()).padStart(2, '0');
  return `${String(date.getFullYear())}-${month}-${day}`;
}

type Box = NonNullable<Awaited<ReturnType<Locator['boundingBox']>>>;

/** The first Monday of the month `monthsAhead` months from now, as `YYYY-MM-DD`. */
function firstMonday(monthsAhead: number): string {
  const now: Date = new Date();
  const date: Date = new Date(now.getFullYear(), now.getMonth() + monthsAhead, 1);
  while (date.getDay() !== 1) {
    date.setDate(date.getDate() + 1);
  }
  const month: string = String(date.getMonth() + 1).padStart(2, '0');
  const day: string = String(date.getDate()).padStart(2, '0');
  return `${String(date.getFullYear())}-${month}-${day}`;
}

async function setDue(window: Page, title: string, date: string): Promise<void> {
  await window.getByTestId(`open-${title}`).click();
  await window.getByTestId('detail-due-date').locator('input').fill(date);
  await window.keyboard.press('Escape');
}

/** Drags a row by small steps, as a person would, so the drag starts and passes over the target. */
async function drag(window: Page, from: Locator, to: Locator): Promise<void> {
  await dragOver(window, from, to);
  await window.mouse.up();
}

/** Drags a row over the target and holds it there, not yet dropped. */
async function dragOver(window: Page, from: Locator, to: Locator): Promise<void> {
  const start: Box | null = await from.boundingBox();
  const end: Box | null = await to.boundingBox();
  if (start === null || end === null) {
    throw new Error('The row or the target is not showing.');
  }
  await window.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await window.mouse.down();
  await window.mouse.move(start.x + start.width / 2 + 10, start.y + start.height / 2 + 10, { steps: 5 });
  await window.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 20 });
  await window.mouse.move(end.x + end.width / 2 + 2, end.y + end.height / 2, { steps: 2 });
}

test('groups overdue to-dos at the top of Today, and lists them in Overdue', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openList(orbit.window, 'To-dos');
    await quickAdd(orbit.window, 'Pay the gas bill');
    await setDue(orbit.window, 'Pay the gas bill', localDate(-2));
    await quickAdd(orbit.window, 'Call the plumber');
    await setDue(orbit.window, 'Call the plumber', localDate(0));

    await orbit.window.getByTestId('smart-today').click();
    await expect(orbit.window.getByTestId('group-overdue')).toHaveText('Overdue');
    await expect(orbit.window.getByTestId('todo-rows-overdue')).toContainText('Pay the gas bill');
    await expect(orbit.window.getByTestId('todo-rows-today')).toContainText('Call the plumber');

    await orbit.window.getByTestId('smart-overdue').click();
    await expect(orbit.window.getByTestId('todo-heading')).toHaveText('Overdue');
    await expect(orbit.window.getByTestId('todo-Pay the gas bill')).toBeVisible();
    await expect(orbit.window.getByTestId('todo-Call the plumber')).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});

test('shows a tag’s to-dos from the sidebar, renames the tag everywhere and deletes it', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openList(orbit.window, 'To-dos');
    await quickAdd(orbit.window, 'Book the boiler service #house');
    await quickAdd(orbit.window, 'Water the garden');

    await orbit.window.getByTestId('tag-house').click();
    await expect(orbit.window.getByTestId('todo-heading')).toHaveText('#house');
    await expect(orbit.window.getByTestId('todo-Book the boiler service')).toBeVisible();
    await expect(orbit.window.getByTestId('todo-Water the garden')).toHaveCount(0);

    await orbit.window.getByTestId('tag-actions').click();
    await orbit.window.getByTestId('rename-tag').click();
    const name: Locator = orbit.window.getByTestId('tag-name').locator('input');
    await name.fill('home');
    await orbit.window.getByTestId('tag-rename-confirm').click();
    await expect(orbit.window.getByTestId('todo-heading')).toHaveText('#home');
    await expect(orbit.window.getByTestId('tag-house')).toHaveCount(0);
    await expect(orbit.window.getByTestId('todo-Book the boiler service')).toContainText('#home');

    await orbit.window.getByTestId('tag-actions').click();
    await orbit.window.getByTestId('delete-tag').click();
    await orbit.window.getByRole('button', { name: 'Delete tag', exact: true }).click();
    await expect(orbit.window.getByTestId('tag-home')).toHaveCount(0);
    await expect(orbit.window.getByTestId('todo-heading')).toHaveText('Today');
  } finally {
    await orbit.dispose();
  }
});

test('keeps a to-do with a later start date out of Today, in Anytime, across a restart', async (): Promise<void> => {
  const first: OrbitApp = await OrbitApp.launch();
  await openList(first.window, 'To-dos');
  await quickAdd(first.window, 'Renew the car tax today');
  await first.window.getByTestId('open-Renew the car tax').click();
  await first.window.getByTestId('detail-start-date').locator('input').fill(localDate(3));
  await expect(first.window.getByTestId('todo-Renew the car tax').getByTestId('row-starts')).toBeVisible();
  await first.window.keyboard.press('Escape');

  await first.window.getByTestId('smart-today').click();
  await expect(first.window.getByTestId('todo-Renew the car tax')).toHaveCount(0);
  await first.close();

  const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
  try {
    await second.window.getByTestId('part-todos').click();
    await second.window.getByTestId('smart-anytime').click();
    await expect(second.window.getByTestId('todo-heading')).toHaveText('Anytime');
    await expect(second.window.getByTestId('todo-Renew the car tax')).toBeVisible();
  } finally {
    await second.dispose();
  }
});

test('repeats a to-do on the first Monday of the month until a day', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openList(orbit.window, 'To-dos');
    await quickAdd(orbit.window, 'Team breakfast');
    await setDue(orbit.window, 'Team breakfast', firstMonday(2));
    await orbit.window.getByTestId('open-Team breakfast').click();
    await orbit.window.getByTestId('detail-repeat').locator('select').selectOption('monthly');
    await expect(orbit.window.getByTestId('repeat-monthly')).toContainText('first Monday');
    await orbit.window.getByTestId('repeat-monthly').locator('select').selectOption('weekday-of-month');
    await expect(orbit.window.getByTestId('repeat-sentence')).toHaveText('Every month on the first Monday');
    await orbit.window.getByTestId('repeat-end').locator('select').selectOption('on-date');
    const until: string = `${firstMonday(5).slice(0, 8)}28`;
    await orbit.window.getByTestId('repeat-until').locator('input').fill(until);
    await expect(orbit.window.getByTestId('repeat-sentence')).toHaveText(
      `Every month on the first Monday, until ${until}`,
    );
    await orbit.window.keyboard.press('Escape');

    await orbit.window.getByTestId('complete-Team breakfast').click();
    await expect(orbit.window.getByText(`The next one is due ${firstMonday(3)}.`)).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});

test('drags a to-do onto another list, and onto Today to make it due today', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openList(orbit.window, 'To-dos');
    await orbit.window.getByTestId('new-list').click();
    const name: Locator = orbit.window.getByTestId('new-list-name').locator('input');
    await name.fill('Garden');
    await name.press('Enter');
    await expect(orbit.window.getByTestId('todo-heading')).toHaveText('Garden');

    await openList(orbit.window, 'To-dos');
    await quickAdd(orbit.window, 'Mow the lawn');
    await quickAdd(orbit.window, 'Sweep the path');
    await drag(orbit.window, orbit.window.getByTestId('todo-Mow the lawn'), orbit.window.getByTestId('list-Garden'));
    await expect(orbit.window.getByTestId('todo-rows').getByTestId('todo-Mow the lawn')).toHaveCount(0);

    await drag(orbit.window, orbit.window.getByTestId('todo-Sweep the path'), orbit.window.getByTestId('smart-today'));
    await expect(orbit.window.getByTestId('todo-Sweep the path')).toContainText('Today');

    await openList(orbit.window, 'Garden');
    await expect(orbit.window.getByTestId('todo-Mow the lawn')).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});

test('drags a to-do onto Tomorrow, lit up while over it, bringing a later start date back', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await openList(orbit.window, 'To-dos');
    await quickAdd(orbit.window, 'Book the vet');
    await orbit.window.getByTestId('open-Book the vet').click();
    await orbit.window.getByTestId('detail-due-date').locator('input').fill(localDate(9));
    await orbit.window.getByTestId('detail-start-date').locator('input').fill(localDate(6));
    await orbit.window.keyboard.press('Escape');

    const tomorrow: Locator = orbit.window.locator('li', { has: orbit.window.getByTestId('smart-tomorrow') });
    await dragOver(
      orbit.window,
      orbit.window.getByTestId('todo-Book the vet'),
      orbit.window.getByTestId('smart-tomorrow'),
    );
    await expect(tomorrow).toHaveClass(/sidebar__drop--aimed/);
    await orbit.window.mouse.up();
    await expect(tomorrow).not.toHaveClass(/sidebar__drop--aimed/);
    await expect(orbit.window.getByTestId('todo-Book the vet')).toContainText('Tomorrow');

    await orbit.window.getByTestId('open-Book the vet').click();
    await expect(orbit.window.getByTestId('detail-start-date').locator('input')).toHaveValue(localDate(1));
    await orbit.window.keyboard.press('Escape');

    await orbit.window.getByTestId('smart-tomorrow').click();
    await expect(orbit.window.getByTestId('todo-heading')).toHaveText('Tomorrow');
    await expect(orbit.window.getByTestId('todo-Book the vet')).toBeVisible();

    await drag(orbit.window, orbit.window.getByTestId('todo-Book the vet'), orbit.window.getByTestId('smart-today'));
    await expect(orbit.window.getByTestId('todo-Book the vet')).toHaveCount(0);
    await orbit.window.getByTestId('smart-today').click();
    await expect(orbit.window.getByTestId('todo-Book the vet')).toContainText('Today');
  } finally {
    await orbit.dispose();
  }
});

test('adds a section, drags a to-do into it, and keeps it folded across a restart', async (): Promise<void> => {
  const first: OrbitApp = await OrbitApp.launch();
  await openList(first.window, 'To-dos');
  await quickAdd(first.window, 'Buy stamps');
  await first.window.getByTestId('list-actions').click();
  await first.window.getByTestId('add-section').click();
  await first.window.getByTestId('name-dialog-field').locator('input').fill('Errands');
  await first.window.getByTestId('name-dialog-confirm').click();
  await expect(first.window.getByTestId('section-Errands')).toBeVisible();

  await drag(first.window, first.window.getByTestId('todo-Buy stamps'), first.window.getByTestId('todo-rows-Errands'));
  await expect(first.window.getByTestId('todo-rows-Errands')).toContainText('Buy stamps');

  await first.window.getByTestId('fold-Errands').click();
  await expect(first.window.getByTestId('todo-rows-Errands').getByTestId('todo-Buy stamps')).toHaveCount(0);
  await first.close();

  const second: OrbitApp = await OrbitApp.launch(first.dataFolder);
  try {
    await openList(second.window, 'To-dos');
    await expect(second.window.getByTestId('section-Errands')).toBeVisible();
    await expect(second.window.getByTestId('todo-rows-Errands').getByTestId('todo-Buy stamps')).toHaveCount(0);
    await second.window.getByTestId('fold-Errands').click();
    await expect(second.window.getByTestId('todo-rows-Errands')).toContainText('Buy stamps');
  } finally {
    await second.dispose();
  }
});
