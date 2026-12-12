import { expect, type Locator, type Request, test } from '@playwright/test';

import { expectNoteBody, fillNoteBody, noteBody } from './note-body';
import { OrbitApp } from './orbit-app';

// The notes editor (#69): formatting shown as you type, the Markdown kept exactly, pasted web
// content cleaned, and typing that stays quick in a long note.

test('shows formatting in place, the Markdown on the caret line, and the source on request', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-notes').click();
    await orbit.window.getByTestId('new-note').click();
    const markdown: string =
      '# Plan\n\nShip **the release** and see [[Roadmap]].\n\n- [ ] Write notes\n\n| Who | What |\n| --- | --- |\n| Sam | Docs |\n';
    await fillNoteBody(orbit.window, markdown);
    const body: Locator = noteBody(orbit.window);
    // Leave the editor: every line shows formatted.
    await orbit.window.getByTestId('note-title').click();
    await expect(body.locator('.cm-lp-strong')).toHaveText('the release');
    await expect(body).not.toContainText('**');
    await expect(body.locator('.cm-lp-wikilink')).toHaveText('Roadmap');
    await expect(body.locator('input.cm-lp-task')).toHaveCount(1);
    await expect(body.locator('.cm-lp-table td').first()).toHaveText('Sam');

    // Tick the box drawn in place: only that character of the Markdown changes.
    await body.locator('input.cm-lp-task').click();
    await expectNoteBody(orbit.window, markdown.replace('- [ ]', '- [x]'));

    // Into the table, then Tab to the next cell and type.
    await body.locator('.cm-lp-table td').first().click();
    await expect(body.locator('.cm-lp-table')).toHaveCount(0);
    await orbit.window.keyboard.press('Tab');
    await orbit.window.keyboard.type('Guides ');
    await expectNoteBody(orbit.window, /\| Sam \| Guides Docs \|\n$/);

    await orbit.window.getByTestId('show-source').click();
    await expect(body).toContainText('Ship **the release** and see [[Roadmap]].');
    await expect(orbit.window.getByTestId('save-state')).toHaveText('Saved');
  } finally {
    await orbit.dispose();
  }
});

test('pastes web content as clean Markdown, never running or fetching anything', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    const fetched: Array<string> = [];
    orbit.window.on('request', (request: Request): void => {
      fetched.push(request.url());
    });
    await orbit.window.getByTestId('part-notes').click();
    await orbit.window.getByTestId('new-note').click();
    const body: Locator = noteBody(orbit.window);
    await body.focus();
    await body.evaluate((element: Element): void => {
      const data: DataTransfer = new DataTransfer();
      data.setData(
        'text/html',
        '<style>body{display:none}</style><h2 onclick="window.hacked=1">Trip</h2>' +
          '<p>See <a href="javascript:window.hacked=1">this</a> and <a href="https://example.com/a">that</a>.' +
          '<img src="https://tracker.example/pixel.gif" onerror="window.hacked=1">' +
          '<script>window.hacked=1</script><iframe src="https://tracker.example/frame"></iframe></p>' +
          '<p>&lt;img src=x onerror=window.hacked=1&gt;</p>',
      );
      data.setData('text/plain', 'Trip');
      element.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    });
    await expectNoteBody(
      orbit.window,
      '## Trip\n\nSee this and [that](https://example.com/a).\n\n\\<img src=x onerror=window.hacked=1\\>',
    );
    await orbit.window.getByTestId('note-title').click();
    await expect(body.locator('img, script, iframe, style')).toHaveCount(0);
    await expect(orbit.window.getByTestId('note-preview').locator('img, script, iframe')).toHaveCount(0);
    await expect(orbit.window.getByTestId('note-preview')).toContainText('<img src=x onerror=window.hacked=1>');
    expect(await orbit.window.evaluate((): unknown => Reflect.get(window, 'hacked'))).toBeUndefined();
    expect(fetched.filter((url: string): boolean => url.includes('tracker.example'))).toEqual([]);
  } finally {
    await orbit.dispose();
  }
});

test('stays quick to type in a 10,000-word note', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-notes').click();
    await orbit.window.getByTestId('new-note').click();
    const paragraph: string =
      'The quick brown fox jumps over the **lazy** dog, then links to [[Another note]] and *rests* a while. ';
    const sections: Array<string> = [];
    let words: number = 0;
    for (let index: number = 0; words < 10_000; index++) {
      sections.push(index % 8 === 0 ? `## Part ${String(index)}\n\n- [ ] ${paragraph}` : paragraph);
      words += paragraph.trim().split(/\s+/).length;
    }
    await fillNoteBody(orbit.window, sections.join('\n\n'));
    await expect(orbit.window.getByTestId('word-count')).toHaveText(/^1\d{4} words$/);
    // The caret in the middle of the note.
    const body: Locator = noteBody(orbit.window);
    await body.evaluate((element: Element): void => {
      element.scrollTop = 0;
    });
    await body.locator('.cm-line').nth(6).click();
    await orbit.window.keyboard.press('End');

    // Frames drawn while typing: the longest gap between two is the worst stutter seen.
    await orbit.window.evaluate((): void => {
      const gaps: Array<number> = [];
      let last: number = performance.now();
      const tick = (now: number): void => {
        gaps.push(now - last);
        last = now;
        if (Reflect.get(window, 'typingDone') !== true) {
          requestAnimationFrame(tick);
        }
      };
      Reflect.set(window, 'typingGaps', gaps);
      requestAnimationFrame(tick);
    });
    const typed: string = ' and then some more words typed one key at a time';
    const keys: string = typed.repeat(6);
    const started: number = Date.now();
    await orbit.window.keyboard.type(keys);
    const elapsed: number = Date.now() - started;
    await expectNoteBody(orbit.window, new RegExp(`${typed}${typed}`));
    const gaps: ReadonlyArray<number> = await orbit.window.evaluate((): ReadonlyArray<number> => {
      Reflect.set(window, 'typingDone', true);
      const value: unknown = Reflect.get(window, 'typingGaps');
      return Array.isArray(value) ? value.filter((gap: unknown): gap is number => typeof gap === 'number') : [];
    });
    const sorted: ReadonlyArray<number> = [...gaps].sort((a: number, b: number): number => a - b);
    const p95: number = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
    const longest: number = sorted.at(-1) ?? 0;
    const perKey: number = elapsed / keys.length;
    test.info().annotations.push({
      type: 'typing',
      description: `${String(keys.length)} keys in ${String(elapsed)} ms (${perKey.toFixed(1)} ms a key); frames: p95 ${p95.toFixed(1)} ms, longest ${longest.toFixed(1)} ms`,
    });
    console.log(
      `Typing in a ${String(words)}-word note: ${String(keys.length)} keys in ${String(elapsed)} ms (${perKey.toFixed(1)} ms a key); frame gaps p95 ${p95.toFixed(1)} ms, longest ${longest.toFixed(1)} ms over ${String(gaps.length)} frames`,
    );
    // Generous bounds for a slow container; the numbers above are the measurement.
    expect(perKey).toBeLessThan(50);
    expect(p95).toBeLessThan(100);
  } finally {
    await orbit.dispose();
  }
});
