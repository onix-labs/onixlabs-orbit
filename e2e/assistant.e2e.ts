import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';

// The echo provider answers by repeating the user, so the whole path (connection, agent switch,
// IPC, the agent loop, streaming back to the window) runs without a real AI service.
const fakeAi: Readonly<Record<string, string>> = { ORBIT_FAKE_AI: '1' };

async function addOllamaConnection(orbit: OrbitApp): Promise<void> {
  await orbit.window.getByTestId('part-assistant').click();
  await orbit.window.getByTestId('ai-nav-connections').click();
  await orbit.window.getByTestId('add-connection').click();
  await orbit.window.getByTestId('preset').locator('select').selectOption('ollama');
  await orbit.window.getByTestId('save-connection').click();
  await expect(orbit.window.getByTestId('connection-Ollama (this computer)')).toBeVisible();
}

async function chatWith(orbit: OrbitApp, agent: string, text: string): Promise<void> {
  await orbit.window.getByTestId('ai-nav-agents').click();
  // The native input is visually hidden behind the switch drawn for it, so click the switch, as a
  // person would.
  await orbit.window.getByTestId(`enable-${agent}`).click();
  await expect(orbit.window.getByTestId(`enable-${agent}`).getByRole('switch')).toBeChecked();
  await orbit.window.getByTestId('ai-nav-chat').click();
  await orbit.window.getByTestId('agent-picker').locator('select').selectOption(agent);
  await orbit.window.getByTestId('composer').locator('textarea').fill(text);
  await orbit.window.getByTestId('send').click();
}

test('opens the assistant, with the agents switched off until set up', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-assistant').click();
    await expect(orbit.window).toHaveURL(/\/assistant$/);
    // With nothing connected, the setup is offered; left for now, the agents say they are off.
    await expect(orbit.window.getByTestId('setup-guide')).toBeVisible();
    await orbit.window.getByTestId('setup-dismiss').click();
    await expect(orbit.window.getByTestId('agent-off')).toBeVisible();
    await expect(orbit.window.getByTestId('open-setup')).toBeVisible();
    await expect(orbit.window.getByTestId('send')).toBeDisabled();
    await orbit.window.getByTestId('ai-nav-rules').click();
    await expect(orbit.window.getByRole('heading', { name: 'Rules' })).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});

test('connects an AI, switches an agent on and chats with it', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch(undefined, fakeAi);
  try {
    await addOllamaConnection(orbit);
    await chatWith(orbit, 'mail', 'Hello there');
    const answer: Locator = orbit.window.getByTestId('message-assistant');
    await expect(answer).toHaveText('You said: Hello there');
    await expect(orbit.window.getByTestId('send')).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});

test('sends a text file with a question, and says why a picture or a PDF is not added', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch(undefined, fakeAi);
  try {
    await addOllamaConnection(orbit);
    await chatWith(orbit, 'mail', 'Hello');
    await expect(orbit.window.getByTestId('message-assistant')).toHaveText('You said: Hello');

    const picker: Locator = orbit.window.getByTestId('file-picker');
    await picker.setInputFiles({ name: 'chart.png', mimeType: 'image/png', buffer: Buffer.from('89504e47', 'hex') });
    // Ollama's models may not see pictures, so Orbit says so rather than sending one.
    await expect(orbit.window.getByText(/can’t look at pictures, so “chart\.png” wasn’t added/)).toBeVisible();
    await picker.setInputFiles({ name: 'report.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7') });
    await expect(orbit.window.getByText(/can’t read the text out of PDFs/)).toBeVisible();
    await picker.setInputFiles({ name: 'notes.md', mimeType: 'text/markdown', buffer: Buffer.from('Lunch at noon') });
    await expect(orbit.window.getByTestId('file-chip')).toHaveText(/notes\.md/);

    await orbit.window.getByTestId('composer').locator('textarea').fill('What do my notes say?');
    await orbit.window.getByTestId('send').click();

    await expect(orbit.window.getByTestId('message-file')).toHaveText(/notes\.md/);
    const answer: Locator = orbit.window.getByTestId('message-assistant').last();
    await expect(answer).toContainText('The user added the file “notes.md”');
    await expect(answer).toContainText('Lunch at noon');
    await expect(orbit.window.getByTestId('file-chip')).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});

test('keeps conversations and connections across a restart', async (): Promise<void> => {
  const first: OrbitApp = await OrbitApp.launch(undefined, fakeAi);
  await addOllamaConnection(first);
  await chatWith(first, 'notes', 'Remember this');
  await expect(first.window.getByTestId('message-assistant')).toHaveText('You said: Remember this');
  await first.close();

  const second: OrbitApp = await OrbitApp.launch(first.dataFolder, fakeAi);
  try {
    await second.window.getByTestId('part-assistant').click();
    await second.window.getByTestId('agent-picker').locator('select').selectOption('notes');
    await second.window.getByText('Remember this').first().click();
    await expect(second.window.getByTestId('message-assistant')).toHaveText('You said: Remember this');
  } finally {
    await second.dispose();
  }
});

test('shows an answer formatted, with a table, coloured code and a link that opens a tab', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch(undefined, fakeAi);
  try {
    await addOllamaConnection(orbit);
    await chatWith(
      orbit,
      'todos',
      [
        'Here:',
        '',
        '| Name | Count |',
        '| --- | --- |',
        '| Mail | 3 |',
        '',
        '```js',
        'const total = 3;',
        '```',
        '',
        'See [Orbit](https://example.com/orbit).',
      ].join('\n'),
    );
    const answer: Locator = orbit.window.getByTestId('message-assistant');
    await expect(answer.locator('td').first()).toHaveText('Mail');
    await expect(answer.locator('pre code')).toHaveText('const total = 3;');
    await expect(answer.locator('pre .tok-keyword')).toHaveText('const');
    await expect(answer).not.toContainText('| --- |');

    await answer.getByTestId('copy-code').click();
    await expect
      .poll(async (): Promise<string> =>
        orbit.application.evaluate(async ({ clipboard }): Promise<string> => clipboard.readText()),
      )
      .toBe('const total = 3;');

    await answer.locator('[data-orbit-href="https://example.com/orbit"]').click();
    await expect(orbit.window).toHaveURL(/\/browser$/);
  } finally {
    await orbit.dispose();
  }
});

test('starts a new message from an email address in an answer', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch(undefined, fakeAi);
  try {
    await addOllamaConnection(orbit);
    await chatWith(orbit, 'todos', 'Write to [Ada](mailto:ada@example.com?subject=Engines&bcc=spy@evil.example).');
    const answer: Locator = orbit.window.getByTestId('message-assistant');
    await answer.locator('[data-orbit-mailto]').click();
    await expect(orbit.window).toHaveURL(/\/mail/);
    const dialog: Locator = orbit.window.getByTestId('compose-dialog');
    await expect(dialog.getByLabel('Subject')).toHaveValue('Engines');
    // A blind copy in the link is never carried: the one address is the only one in any field.
    await expect(dialog.getByTestId('address-chip')).toHaveCount(1);
    await expect(dialog.getByTestId('address-chip')).toContainText('ada@example.com');
  } finally {
    await orbit.dispose();
  }
});

test('stops at the step limit, says so, and carries on when asked', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch(undefined, fakeAi);
  try {
    await addOllamaConnection(orbit);
    // Each step lists the to-do lists once; the agent may take 8 steps in one go.
    await chatWith(orbit, 'todos', 'repeat 10 call todos.list-lists {}');
    const paused: Locator = orbit.window.getByTestId('unfinished');
    await expect(paused).toContainText('The agent paused');
    await expect(orbit.window.getByTestId('tool-todos.list-lists')).toHaveCount(8);

    await paused.getByTestId('continue').click();

    await expect(orbit.window.getByTestId('message-assistant').last()).toHaveText('Done after 10 calls.');
    await expect(orbit.window.getByTestId('tool-todos.list-lists')).toHaveCount(10);
    await expect(orbit.window.getByTestId('unfinished')).toHaveCount(0);
  } finally {
    await orbit.dispose();
  }
});

test('asks an edited question in a new conversation, keeping the first', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch(undefined, fakeAi);
  try {
    await addOllamaConnection(orbit);
    await chatWith(orbit, 'notes', 'First words');
    await expect(orbit.window.getByTestId('message-assistant')).toHaveText('You said: First words');

    await orbit.window.getByTestId('edit-question').click();
    await orbit.window.getByTestId('edit-question-text').locator('textarea').fill('Better words');
    await orbit.window.getByTestId('save-question').click();

    await expect(orbit.window.getByTestId('message-assistant')).toHaveText('You said: Better words');
    await expect(orbit.window.getByText('First words').first()).toBeVisible();
  } finally {
    await orbit.dispose();
  }
});
