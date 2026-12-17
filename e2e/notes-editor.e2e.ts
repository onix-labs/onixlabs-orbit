import { expect, type Locator, type Request, test } from '@playwright/test';

import { expectNoteBody, fillNoteBody, noteBody } from './note-body';
import { chooseNoteView, notePreview } from './note-view';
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
    // CodeMirror's own spacers around widgets are empty <img class="cm-widgetBuffer">s.
    await expect(body.locator('script, iframe, style, img:not(.cm-widgetBuffer)')).toHaveCount(0);
    const preview: Locator = await notePreview(orbit.window);
    await expect(preview.locator('img, script, iframe')).toHaveCount(0);
    await expect(preview).toContainText('<img src=x onerror=window.hacked=1>');
    expect(await orbit.window.evaluate((): unknown => Reflect.get(window, 'hacked'))).toBeUndefined();
    expect(fetched.filter((url: string): boolean => url.includes('tracker.example'))).toEqual([]);
  } finally {
    await orbit.dispose();
  }
});

test('shows pictures in place: a dropped one at once, a missing one as a placeholder, none from the internet', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    const fetched: Array<string> = [];
    orbit.window.on('request', (request: Request): void => {
      fetched.push(request.url());
    });
    await orbit.window.getByTestId('part-notes').click();
    await orbit.window.getByTestId('new-note').click();
    const body: Locator = noteBody(orbit.window);
    const gone: string = `${'0'.repeat(64)}.png`;
    await fillNoteBody(
      orbit.window,
      `# Trip\n\n![Gone](attachment:${gone})\n\n![Pixel](https://tracker.example/pixel.png)\n\n`,
    );
    // A 300 by 150 picture dropped where the caret is, at the end.
    await body.evaluate(async (area: Element): Promise<void> => {
      const canvas: HTMLCanvasElement = document.createElement('canvas');
      canvas.width = 300;
      canvas.height = 150;
      const context: CanvasRenderingContext2D | null = canvas.getContext('2d');
      if (context !== null) {
        context.fillStyle = '#3a7';
        context.fillRect(0, 0, 300, 150);
      }
      const blob: Blob | null = await new Promise<Blob | null>((resolve: (blob: Blob | null) => void): void => {
        canvas.toBlob(resolve, 'image/png');
      });
      const files: DataTransfer = new DataTransfer();
      files.items.add(new File(blob === null ? [] : [blob], 'Map.png', { type: 'image/png' }));
      area.dispatchEvent(new DragEvent('drop', { dataTransfer: files, bubbles: true, cancelable: true }));
    });
    await expectNoteBody(orbit.window, /\n\n!\[Map\]\(attachment:[0-9a-f]{64}\.png\)$/);

    // On the caret's line: the Markdown, and the picture below it straight away.
    const picture: Locator = body.locator('img.cm-lp-picture');
    await expect(picture).toHaveCount(1);
    await expect(picture).toHaveAttribute('alt', 'Map');
    await expect
      .poll(async (): Promise<number> => picture.evaluate((image: HTMLImageElement): number => image.naturalWidth))
      .toBe(300);
    await expect(body).toContainText('![Map](attachment:');

    // Away from it: the picture alone, its shape kept; the missing one as a placeholder.
    await orbit.window.getByTestId('note-title').click();
    await expect(body).not.toContainText('![Map]');
    await expect(picture).toHaveCount(1);
    const box: { readonly width: number; readonly height: number } | null = await picture.boundingBox();
    expect(Math.round((box?.width ?? 0) / (box?.height ?? 1))).toBe(2);
    await expect(body.locator('.cm-lp-picture-missing')).toHaveText('Picture not found: Gone');
    await expect(body).toContainText('https://tracker.example/pixel.png');
    expect(fetched.filter((url: string): boolean => url.includes('tracker.example'))).toEqual([]);
    await expect(orbit.window.getByTestId('save-state')).toHaveText('Saved');
  } finally {
    await orbit.dispose();
  }
});

/** What typing a run of keys cost: wall time per key, and the gaps between frames drawn meanwhile. */
interface TypingCost {
  readonly perKey: number;
  readonly p95Frame: number;
  readonly longestFrame: number;
}

async function measureTyping(orbit: OrbitApp, keys: string): Promise<TypingCost> {
  // Frames drawn while typing: the longest gap between two is the worst stutter seen.
  await orbit.window.evaluate((): void => {
    const gaps: Array<number> = [];
    let last: number = performance.now();
    const tick: (now: number) => void = (now: number): void => {
      gaps.push(now - last);
      last = now;
      if (Reflect.get(window, 'typingDone') !== true) {
        requestAnimationFrame(tick);
      }
    };
    Reflect.set(window, 'typingDone', false);
    Reflect.set(window, 'typingGaps', gaps);
    requestAnimationFrame(tick);
  });
  const started: number = Date.now();
  await orbit.window.keyboard.type(keys);
  const elapsed: number = Date.now() - started;
  await expectNoteBody(orbit.window, new RegExp(keys.slice(-20)));
  const gaps: ReadonlyArray<number> = await orbit.window.evaluate((): ReadonlyArray<number> => {
    Reflect.set(window, 'typingDone', true);
    const value: unknown = Reflect.get(window, 'typingGaps');
    return Array.isArray(value) ? value.filter((gap: unknown): gap is number => typeof gap === 'number') : [];
  });
  const sorted: ReadonlyArray<number> = [...gaps].sort((a: number, b: number): number => a - b);
  return {
    perKey: elapsed / keys.length,
    p95Frame: sorted[Math.floor(sorted.length * 0.95)] ?? 0,
    longestFrame: sorted.at(-1) ?? 0,
  };
}

/** Waits until the window has drawn and has nothing left to do, so what comes next is timed alone. */
async function settled(orbit: OrbitApp): Promise<void> {
  await orbit.window.evaluate(async (): Promise<void> => {
    for (let pass: number = 0; pass < 2; pass++) {
      await new Promise<void>((resolve: () => void): void => {
        requestAnimationFrame((): void => {
          requestIdleCallback((): void => resolve(), { timeout: 2000 });
        });
      });
    }
  });
}

test('stays quick to type in a 10,000-word note', async (): Promise<void> => {
  test.setTimeout(180_000);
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
    // The caret near the top of the note, so most of it follows.
    await noteBody(orbit.window).locator('.cm-line').nth(6).click();
    await orbit.window.keyboard.press('End');

    const keys: string = ' and then some more words typed one key at a time'.repeat(3);
    const measured: Array<readonly [string, TypingCost]> = [];
    for (const mode of ['split', 'write'] as const) {
      await chooseNoteView(orbit.window, mode);
      if (mode === 'split') {
        // Typing is timed once the whole note has been drawn beside the editor, not while it is.
        await expect(orbit.window.getByTestId('note-preview').locator('h2').last()).toHaveText(/^Part \d+$/);
      }
      await settled(orbit);
      await noteBody(orbit.window).focus();
      measured.push([mode, await measureTyping(orbit, keys)]);
    }
    const costs: ReadonlyArray<string> = measured.map(
      ([mode, cost]: readonly [string, TypingCost]): string =>
        `${mode}: ${cost.perKey.toFixed(1)} ms a key, frames p95 ${cost.p95Frame.toFixed(1)} ms, longest ${cost.longestFrame.toFixed(1)} ms`,
    );
    const report: string = `Typing ${String(keys.length)} keys in a ${String(words)}-word note. ${costs.join('; ')}`;
    test.info().annotations.push({ type: 'typing', description: report });
    console.log(report);
    for (const [, cost] of measured) {
      // Generous bounds for a busy container (measured: under 10 ms a key, frames every 17 ms).
      expect(cost.perKey).toBeLessThan(40);
      expect(cost.p95Frame).toBeLessThan(50);
    }
  } finally {
    await orbit.dispose();
  }
});
