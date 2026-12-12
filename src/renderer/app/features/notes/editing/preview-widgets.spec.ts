import { EditorView } from '@codemirror/view';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { BulletWidget, CheckboxWidget, parseTable, RuleWidget, TableWidget } from './preview-widgets';

const hostile: string = '<img src=x onerror="window.hacked = true"><script>window.hacked = true</script>&lt;b&gt;';

describe('live preview widgets', (): void => {
  let view: EditorView;

  beforeEach((): void => {
    view = new EditorView({ doc: '', parent: document.body });
  });

  afterEach((): void => {
    view.destroy();
  });

  it('draws table cells as text, never as HTML', (): void => {
    const table: HTMLElement = new TableWidget(
      `| ${hostile} | b |\n| --- | --- |\n| <iframe src="https://evil.example"> | \\| |`,
    ).toDOM(view);
    expect(table.querySelector('img, script, iframe, b')).toBeNull();
    expect([...table.querySelectorAll('th, td')].map((cell: Element): string | null => cell.textContent)).toEqual([
      hostile,
      'b',
      '<iframe src="https://evil.example">',
      '|',
    ]);
    expect(Reflect.get(window, 'hacked')).toBeUndefined();
  });

  it('draws boxes, bullets and rules with no content from the note', (): void => {
    const box: HTMLElement = new CheckboxWidget(true).toDOM(view);
    expect(box instanceof HTMLInputElement && box.checked).toBe(true);
    expect(new BulletWidget().toDOM().textContent).toBe('•');
    expect(new RuleWidget().toDOM().childNodes).toHaveLength(0);
  });

  it('finds where each cell starts in the table source', (): void => {
    const source: string = '| Name | Qty |\n|---|---|\n|  Milk |2|';
    const cells: ReadonlyArray<ReadonlyArray<{ readonly text: string; readonly offset: number }>> = parseTable(source);
    expect(
      cells.map((row: ReadonlyArray<{ readonly text: string }>): ReadonlyArray<string> =>
        row.map((cell: { readonly text: string }): string => cell.text),
      ),
    ).toEqual([
      ['Name', 'Qty'],
      ['Milk', '2'],
    ]);
    expect(source.slice(cells[1]?.[0]?.offset)).toMatch(/^Milk/);
    expect(source.slice(cells[1]?.[1]?.offset)).toMatch(/^2/);
  });
});
