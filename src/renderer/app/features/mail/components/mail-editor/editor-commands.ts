const blockTags: ReadonlyArray<string> = ['DIV', 'P', 'UL', 'OL', 'BLOCKQUOTE'];

/**
 * The formatting the mail editor offers, done with the DOM's own ranges (the browser's
 * `execCommand` is deprecated). Each works on the selection inside one editor's element and leaves
 * only the markup `htmlToMailMarkdown` understands.
 */
export class EditorCommands {
  public constructor(private readonly root: HTMLElement) {}

  /**
   * Makes the selection bold or italic, or takes that off when it already is.
   * @param tagName `STRONG` or `EM`.
   */
  public toggleInline(tagName: string): void {
    const range: Range | undefined = this.range();
    if (range === undefined) {
      return;
    }
    const existing: Element | undefined = this.enclosing(range.commonAncestorContainer, [tagName]);
    if (existing !== undefined) {
      this.unwrap(existing);
      return;
    }
    if (range.collapsed) {
      return;
    }
    const element: HTMLElement = this.document().createElement(tagName);
    element.appendChild(range.extractContents());
    range.insertNode(element);
    this.select(element);
  }

  /**
   * Turns the selected lines into a list, or back into lines when they already are one.
   * @param tagName `UL` or `OL`.
   */
  public toggleList(tagName: string): void {
    const lines: ReadonlyArray<Element> = this.selectedBlocks();
    const first: Element | undefined = lines[0];
    if (first === undefined) {
      return;
    }
    if (lines.length === 1 && first.tagName === tagName) {
      for (const item of Array.from(first.children)) {
        const line: HTMLElement = this.document().createElement('div');
        line.append(...Array.from(item.childNodes));
        first.before(line);
      }
      first.remove();
      return;
    }
    const list: HTMLElement = this.document().createElement(tagName);
    for (const line of lines) {
      const items: ReadonlyArray<Element> =
        line.tagName === 'UL' || line.tagName === 'OL' ? Array.from(line.children) : [line];
      for (const source of items) {
        const item: HTMLElement = this.document().createElement('li');
        item.append(...Array.from(source.childNodes));
        list.appendChild(item);
      }
    }
    first.before(list);
    for (const line of lines) {
      line.remove();
    }
  }

  /** Quotes the selected lines, or takes the quote off. */
  public toggleQuote(): void {
    const lines: ReadonlyArray<Element> = this.selectedBlocks();
    const first: Element | undefined = lines[0];
    if (first === undefined) {
      return;
    }
    if (lines.length === 1 && first.tagName === 'BLOCKQUOTE') {
      this.unwrap(first);
      return;
    }
    const quote: HTMLElement = this.document().createElement('blockquote');
    first.before(quote);
    quote.append(...lines);
  }

  /**
   * Links the selection to an address, or puts the address in as its own link when nothing is
   * selected. Only web and mail addresses are taken.
   * @param href The address.
   * @param range Where; the selection unless given (one kept from before the address was typed).
   * @returns Returns `false` when the address isn't a web or mail address.
   */
  public link(href: string, range: Range | undefined = this.range()): boolean {
    if (!/^(https?:|mailto:)/i.test(href) || range === undefined) {
      return false;
    }
    const anchor: HTMLAnchorElement = this.document().createElement('a');
    anchor.href = href;
    if (range.collapsed) {
      anchor.textContent = href;
    } else {
      anchor.appendChild(range.extractContents());
    }
    range.insertNode(anchor);
    this.select(anchor);
    return true;
  }

  /**
   * Puts cleaned content in place of the selection, as a paste does.
   * @param fragment The content, already made safe.
   */
  public insert(fragment: DocumentFragment): void {
    const range: Range | undefined = this.range() ?? this.endRange();
    range.deleteContents();
    const last: ChildNode | null = fragment.lastChild;
    range.insertNode(fragment);
    if (last !== null) {
      const after: Range = this.document().createRange();
      after.setStartAfter(last);
      after.collapse(true);
      this.selection()?.removeAllRanges();
      this.selection()?.addRange(after);
    }
  }

  /** The selection, when it is inside this editor; kept so a link can be added after typing its address. */
  public range(): Range | undefined {
    const selection: Selection | null = this.selection();
    if (selection === null || selection.rangeCount === 0) {
      return undefined;
    }
    const range: Range = selection.getRangeAt(0);
    return this.root.contains(range.commonAncestorContainer) ? range : undefined;
  }

  private endRange(): Range {
    const range: Range = this.document().createRange();
    range.selectNodeContents(this.root);
    range.collapse(false);
    return range;
  }

  // The editor's top-level lines the selection touches, gathering loose text into lines first.
  private selectedBlocks(): ReadonlyArray<Element> {
    this.gatherLines();
    const range: Range | undefined = this.range();
    if (range === undefined) {
      return [];
    }
    // A range on the editor itself counts its children by offset.
    const start: Element | undefined =
      range.startContainer === this.root
        ? this.topLevel(this.root.childNodes[range.startOffset] ?? this.root.lastChild)
        : this.topLevel(range.startContainer);
    const end: Element | undefined =
      range.endContainer === this.root
        ? this.topLevel(this.root.childNodes[Math.max(0, range.endOffset - 1)] ?? this.root.lastChild)
        : this.topLevel(range.endContainer);
    if (start === undefined || end === undefined) {
      return [];
    }
    const blocks: Array<Element> = [];
    for (let block: Element | null = start; block !== null; block = block.nextElementSibling) {
      blocks.push(block);
      if (block === end) {
        break;
      }
    }
    return blocks;
  }

  // Chromium leaves the first line typed as bare text in the editor; wrap runs of it in a div.
  private gatherLines(): void {
    let line: HTMLElement | undefined;
    for (const node of Array.from(this.root.childNodes)) {
      const isBlock: boolean = node instanceof Element && blockTags.includes(node.tagName);
      if (isBlock) {
        line = undefined;
        continue;
      }
      if (line === undefined) {
        line = this.document().createElement('div');
        node.before(line);
      }
      line.appendChild(node);
    }
  }

  private topLevel(node: Node | null): Element | undefined {
    let current: Node | null = node;
    while (current !== null && current.parentNode !== this.root) {
      current = current.parentNode;
    }
    return current instanceof Element ? current : undefined;
  }

  private enclosing(node: Node, tagNames: ReadonlyArray<string>): Element | undefined {
    for (let current: Node | null = node; current !== null && current !== this.root; current = current.parentNode) {
      if (current instanceof Element && tagNames.includes(current.tagName)) {
        return current;
      }
    }
    return undefined;
  }

  private unwrap(element: Element): void {
    element.replaceWith(...Array.from(element.childNodes));
  }

  private select(node: Node): void {
    const range: Range = this.document().createRange();
    range.selectNodeContents(node);
    this.selection()?.removeAllRanges();
    this.selection()?.addRange(range);
  }

  private selection(): Selection | null {
    return this.document().getSelection();
  }

  private document(): Document {
    return this.root.ownerDocument;
  }
}
