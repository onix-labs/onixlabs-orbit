import { EditorSelection } from '@codemirror/state';
import { type EditorView, WidgetType } from '@codemirror/view';

// Every widget here builds its DOM with createElement and textContent. None ever sets innerHTML:
// the text comes from the note, and must show as text whatever it contains.

/**
 * A checklist box shown in place of `[ ]` or `[x]`; clicking it ticks the source.
 */
export class CheckboxWidget extends WidgetType {
  public constructor(private readonly checked: boolean) {
    super();
  }

  public override eq(other: CheckboxWidget): boolean {
    return other.checked === this.checked;
  }

  public toDOM(view: EditorView): HTMLElement {
    const box: HTMLInputElement = document.createElement('input');
    box.type = 'checkbox';
    box.className = 'cm-lp-task';
    box.checked = this.checked;
    box.setAttribute('aria-label', this.checked ? 'Done' : 'Not done');
    box.addEventListener('mousedown', (event: MouseEvent): void => {
      event.preventDefault();
    });
    box.addEventListener('click', (event: MouseEvent): void => {
      event.preventDefault();
      if (view.state.readOnly) {
        return;
      }
      const at: number = view.posAtDOM(box);
      const marker: string = view.state.sliceDoc(at, at + 3);
      if (/^\[[ xX]\]$/.test(marker)) {
        view.dispatch({
          changes: { from: at + 1, to: at + 2, insert: marker[1] === ' ' ? 'x' : ' ' },
          userEvent: 'input.toggle',
        });
      }
    });
    return box;
  }

  public override ignoreEvent(): boolean {
    return true;
  }
}

/**
 * A bullet shown in place of a list's `-`, `*` or `+`.
 */
export class BulletWidget extends WidgetType {
  public override eq(): boolean {
    return true;
  }

  public toDOM(): HTMLElement {
    const bullet: HTMLSpanElement = document.createElement('span');
    bullet.className = 'cm-lp-bullet';
    bullet.textContent = '•';
    return bullet;
  }
}

/**
 * A line shown in place of `---`.
 */
export class RuleWidget extends WidgetType {
  public override eq(): boolean {
    return true;
  }

  public toDOM(): HTMLElement {
    const rule: HTMLSpanElement = document.createElement('span');
    rule.className = 'cm-lp-rule';
    rule.setAttribute('role', 'separator');
    return rule;
  }
}

/** A cell of a table drawn by {@link TableWidget}: its text and where it starts in the table's source. */
interface TableCell {
  readonly text: string;
  readonly offset: number;
}

/**
 * A Markdown table drawn as a table while the caret is elsewhere. Clicking a cell puts the caret
 * in that cell's source, which shows the table's Markdown again for editing.
 */
export class TableWidget extends WidgetType {
  private readonly rows: ReadonlyArray<ReadonlyArray<TableCell>>;

  public constructor(private readonly source: string) {
    super();
    this.rows = parseTable(source);
  }

  public override eq(other: TableWidget): boolean {
    return other.source === this.source;
  }

  public toDOM(view: EditorView): HTMLElement {
    const wrapper: HTMLDivElement = document.createElement('div');
    wrapper.className = 'cm-lp-table';
    const table: HTMLTableElement = document.createElement('table');
    this.rows.forEach((row: ReadonlyArray<TableCell>, index: number): void => {
      const line: HTMLTableRowElement = document.createElement('tr');
      for (const cell of row) {
        const element: HTMLTableCellElement = document.createElement(index === 0 ? 'th' : 'td');
        element.textContent = cell.text;
        element.addEventListener('mousedown', (event: MouseEvent): void => {
          event.preventDefault();
          const at: number = view.posAtDOM(wrapper) + cell.offset;
          view.dispatch({ selection: EditorSelection.cursor(at), scrollIntoView: true });
          view.focus();
        });
        line.appendChild(element);
      }
      table.appendChild(line);
    });
    wrapper.appendChild(table);
    return wrapper;
  }

  public override ignoreEvent(): boolean {
    return true;
  }
}

/**
 * A table's rows and cells, without the delimiter row, each cell's text trimmed and its escaped
 * bars unescaped, and where its text starts.
 * @param source The table's Markdown.
 * @returns Returns the rows.
 */
export function parseTable(source: string): ReadonlyArray<ReadonlyArray<TableCell>> {
  const rows: Array<ReadonlyArray<TableCell>> = [];
  let lineStart: number = 0;
  source.split('\n').forEach((line: string, index: number): void => {
    if (index !== 1) {
      const cells: Array<TableCell> = [];
      const bars: ReadonlyArray<number> = [...line.matchAll(/(?<!\\)\|/g)].map(
        (match: RegExpMatchArray): number => match.index ?? 0,
      );
      const edges: Array<number> = [-1, ...bars, line.length];
      for (let each: number = 0; each < edges.length - 1; each++) {
        const from: number = (edges[each] ?? 0) + 1;
        const to: number = edges[each + 1] ?? line.length;
        const raw: string = line.slice(from, to);
        const isOuter: boolean = raw.trim() === '' && (each === 0 || each === edges.length - 2);
        if (!isOuter) {
          const lead: number = raw.length - raw.trimStart().length;
          cells.push({ text: raw.trim().replace(/\\\|/g, '|'), offset: lineStart + from + lead });
        }
      }
      rows.push(cells);
    }
    lineStart += line.length + 1;
  });
  return rows;
}
