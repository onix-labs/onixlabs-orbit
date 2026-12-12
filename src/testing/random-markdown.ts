/**
 * Random Markdown documents for property tests: every block and inline form a note might hold, and
 * the awkward bytes around them (Windows and old-Mac line endings, mixed in one note, tabs,
 * trailing spaces, non-breaking and zero-width spaces, emoji, combining accents, right-to-left
 * text, a byte-order mark), from a seed so a failure can be repeated.
 */
export class RandomMarkdown {
  private state: number;

  public constructor(seed: number) {
    this.state = seed >>> 0;
  }

  /**
   * A whole document.
   * @returns Returns the Markdown.
   */
  public document(): string {
    const blocks: Array<string> = [];
    const count: number = this.int(0, 14);
    for (let index: number = 0; index < count; index++) {
      blocks.push(this.block(0));
    }
    const lines: ReadonlyArray<string> = blocks.join(this.pick(['\n\n', '\n', '\n\n\n', '\n \n'])).split('\n');
    const ending: string = this.pick(['\n', '\n', '\n', '\r\n', 'mixed']);
    let text: string = lines
      .map((line: string, index: number): string => {
        if (index === lines.length - 1) {
          return line;
        }
        return `${line}${ending === 'mixed' ? this.pick(['\n', '\r\n', '\r', '\n']) : ending}`;
      })
      .join('');
    if (this.chance(0.4)) {
      text += ending === 'mixed' ? '\n' : ending;
    }
    if (this.chance(0.05)) {
      text = `﻿${text}`;
    }
    if (this.chance(0.1)) {
      text = `${this.pick(['\n', '\n\n', '   \n', '\t\n'])}${text}`;
    }
    return text;
  }

  private block(depth: number): string {
    switch (this.int(0, 13)) {
      case 0:
        return `${'#'.repeat(this.int(1, 6))}${this.pick([' ', '  ', '\t'])}${this.inline()}${this.pick(['', '', ' #', ' ##'])}`;
      case 1:
        return `${this.inline()}\n${this.pick(['===', '---', '=', '-----'])}`;
      case 2:
        return this.list(depth);
      case 3:
        return this.quote(depth);
      case 4:
        return this.fence();
      case 5:
        return `    ${this.words()}\n\t${this.words()}`;
      case 6:
        return this.table();
      case 7:
        return this.pick([
          '<div class="note">\n<b>bold</b> <script>alert(1)</script>\n</div>',
          '<!-- a comment\nover lines -->',
          '<details><summary>More</summary>\n\nHidden *text*\n</details>',
          '<img src="https://example.com/a.png" onerror="alert(1)">',
          '<iframe src="javascript:alert(1)"></iframe>',
        ]);
      case 8:
        return this.pick(['---', '***', '___', '- - -', ' * * *']);
      case 9:
        return `[ref]: https://example.com/${this.word()} "Title"`;
      default:
        return Array.from({ length: this.int(1, 3) }, (): string => this.inline()).join(
          this.pick(['\n', '  \n', '\\\n', '\t\n']),
        );
    }
  }

  private list(depth: number): string {
    const ordered: boolean = this.chance(0.4);
    const marker: string = ordered ? this.pick(['1.', '1)', '7.']) : this.pick(['-', '*', '+']);
    const indent: string = this.pick(['  ', '    ', '\t', '   ']).repeat(depth);
    const items: Array<string> = [];
    const count: number = this.int(1, 5);
    for (let index: number = 0; index < count; index++) {
      const task: string = this.chance(0.3) ? this.pick(['[ ] ', '[x] ', '[X] ']) : '';
      items.push(`${indent}${marker}${this.pick([' ', ' ', '  ', '\t'])}${task}${this.inline()}${this.trailing()}`);
      if (depth < 3 && this.chance(0.25)) {
        items.push(this.list(depth + 1));
      }
    }
    return items.join('\n');
  }

  private quote(depth: number): string {
    const prefix: string = this.pick(['> ', '>', '> > ', '>\t']);
    const inner: string = depth < 2 && this.chance(0.3) ? this.block(depth + 1) : this.inline();
    return inner
      .split('\n')
      .map((line: string): string => `${prefix}${line}`)
      .join('\n');
  }

  private fence(): string {
    const fence: string = this.pick(['```', '~~~', '````']);
    const info: string = this.pick([
      '',
      'ts',
      'typescript',
      'python',
      'js {.line-numbers}',
      'nosuchlanguage',
      'html',
      'sql',
      'rust',
    ]);
    const body: string = Array.from({ length: this.int(0, 4) }, (): string =>
      this.pick([
        'const a = "b";\t// c',
        'def f(x):\n    return x * 2',
        '<p onclick="x()">hi</p>',
        '   ',
        '',
        '```not a close',
        'SELECT * FROM t;',
      ]),
    ).join('\n');
    return this.chance(0.1) ? `${fence}${info}\n${body}` : `${fence}${info}\n${body}\n${fence}`;
  }

  private table(): string {
    const columns: number = this.int(1, 4);
    const outer: boolean = this.chance(0.7);
    const row: (cells: ReadonlyArray<string>) => string = (cells: ReadonlyArray<string>): string =>
      outer ? `| ${cells.join(' | ')} |` : cells.join(' | ');
    const lines: Array<string> = [
      row(Array.from({ length: columns }, (): string => this.word())),
      row(Array.from({ length: columns }, (): string => this.pick(['---', ':--', '--:', ':-:', '-']))),
    ];
    for (let index: number = this.int(0, 4); index > 0; index--) {
      const cells: number = this.chance(0.2) ? this.int(0, columns + 1) : columns;
      lines.push(
        row(Array.from({ length: cells }, (): string => this.pick([this.inline(), 'a \\| b', '', ' `x|y` ']))),
      );
    }
    return lines.join('\n');
  }

  private inline(): string {
    const pieces: Array<string> = [];
    for (let count: number = this.int(1, 6); count > 0; count--) {
      pieces.push(
        this.pick([
          this.words(),
          `**${this.words()}**`,
          `*${this.word()}*`,
          `_${this.word()}_`,
          `~~${this.word()}~~`,
          `\`${this.word()}\``,
          `[${this.word()}](https://example.com/${this.word()} "t")`,
          `![${this.word()}](attachment:${'a'.repeat(64)}.png)`,
          `[[${this.word()}]]`,
          `[[${this.word()}|${this.word()}]]`,
          `<span style="color:red">${this.word()}</span>`,
          `[js](javascript:alert(1))`,
          '<https://example.com>',
          '\\*not em\\*',
          '😀 👍🏽 👩‍👩‍👧',
          'é ñ ǟ',
          'שלום עולם',
          '中文字符',
          'non breaking​zero‍width',
          '\tafter tab',
          'line separator',
          '&amp; &lt;b&gt; &#x27;',
          '**unclosed',
          '[[unclosed',
        ]),
      );
    }
    return pieces.join(this.pick([' ', ' ', '  ', '\t']));
  }

  private words(): string {
    return Array.from({ length: this.int(1, 6) }, (): string => this.word()).join(' ');
  }

  private word(): string {
    return this.pick(['note', 'plan', 'Café', 'naïve', 'release', 'x', 'Über', 'déjà', 'milk', 'eggs', '42']);
  }

  private trailing(): string {
    return this.pick(['', '', '', ' ', '  ', '\t', ' \t ']);
  }

  private pick<T>(options: ReadonlyArray<T>): T {
    const chosen: T | undefined = options[this.int(0, options.length - 1)];
    if (chosen === undefined) {
      throw new Error('Nothing to pick from.');
    }
    return chosen;
  }

  private chance(probability: number): boolean {
    return this.next() < probability;
  }

  private int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  /** mulberry32: small, fast and the same on every machine. */
  private next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let value: number = this.state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  }
}
