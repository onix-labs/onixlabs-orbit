import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  input,
  type InputSignal,
  model,
  type ModelSignal,
  signal,
  viewChild,
  type Signal,
  ViewEncapsulation,
  type WritableSignal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { EventNotesHtml } from '../../services/event-notes-html';

/**
 * An event's formatted notes: bold, italic, lists and links, typed or pasted. What is pasted goes
 * through the same safety rules as notes from elsewhere before it lands (no scripts, handlers,
 * frames or pictures), and so does everything the editor hands back. A link opens in the
 * system's browser with ⌘-click, or with a click when the notes can't be changed.
 */
@Component({
  selector: 'app-notes-editor',
  imports: [Button, Icon, TextField],
  templateUrl: './notes-editor.html',
  styleUrl: './notes-editor.scss',
  // The notes' own paragraphs and links are styled, so styles are not scoped to the template.
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotesEditor {
  /** The notes as safe HTML; set from outside only before the editor shows. */
  public readonly html: ModelSignal<string> = model<string>('');
  public readonly disabled: InputSignal<boolean> = input<boolean>(false);
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly urlType: TextFieldType = TextFieldType.Url;
  /** Whether the link address field is showing. */
  protected readonly isLinking: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly linkAddress: WritableSignal<string> = signal<string>('');
  private readonly surface: Signal<ElementRef<HTMLElement> | undefined> = viewChild<ElementRef<HTMLElement>>('surface');
  /** The selection the link goes on, kept while the address is typed. */
  private savedRange: Range | undefined = undefined;

  public constructor(
    private readonly notesHtml: EventNotesHtml,
    private readonly bridge: OrbitBridge,
  ) {
    afterNextRender((): void => {
      const element: HTMLElement | undefined = this.surface()?.nativeElement;
      if (element !== undefined) {
        // Safe: the HTML was sanitised, and is sanitised again here before it is shown.
        element.innerHTML = this.notesHtml.sanitize(this.html());
      }
    });
  }

  /**
   * Makes the selection bold or italic, or takes that off when it already is; done with ranges, as
   * the browser's own `execCommand` is deprecated.
   * @param tagName `B` or `I`.
   */
  protected toggleInline(tagName: string): void {
    const range: Range | undefined = this.selectedRange();
    if (range === undefined) {
      return;
    }
    const start: Node = range.commonAncestorContainer;
    const existing: Element | null = (start instanceof Element ? start : start.parentElement)?.closest(tagName) ?? null;
    if (existing !== null && this.surface()?.nativeElement.contains(existing) === true) {
      existing.replaceWith(...Array.from(existing.childNodes));
    } else if (!range.collapsed) {
      const element: HTMLElement = document.createElement(tagName);
      element.append(range.extractContents());
      range.insertNode(element);
    }
    this.changed();
  }

  /** Turns the selected text into a bulleted list, a line an item. */
  protected makeList(): void {
    const range: Range | undefined = this.selectedRange();
    if (range === undefined) {
      return;
    }
    const lines: ReadonlyArray<string> = range
      .toString()
      .split('\n')
      .map((line: string): string => line.trim())
      .filter((line: string): boolean => line !== '');
    const list: HTMLElement = document.createElement('ul');
    for (const line of lines.length === 0 ? [''] : lines) {
      const item: HTMLElement = document.createElement('li');
      item.textContent = line;
      list.append(item);
    }
    range.deleteContents();
    range.insertNode(list);
    this.changed();
  }

  /** ⌘-Return on a link opens it, as ⌘-click does. */
  protected async onKeydown(event: KeyboardEvent): Promise<void> {
    if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)) {
      return;
    }
    const node: Node | null | undefined = document.getSelection()?.anchorNode;
    const anchor: HTMLAnchorElement | null =
      (node instanceof Element ? node : (node?.parentElement ?? null))?.closest('a') ?? null;
    if (anchor !== null) {
      event.preventDefault();
      await this.open(anchor);
    }
  }

  protected startLink(): void {
    const selection: Selection | null = document.getSelection();
    this.savedRange = selection !== null && selection.rangeCount > 0 ? selection.getRangeAt(0).cloneRange() : undefined;
    this.linkAddress.set('');
    this.isLinking.set(true);
  }

  protected addLink(): void {
    const address: string = this.linkAddress().trim();
    const element: HTMLElement | undefined = this.surface()?.nativeElement;
    this.isLinking.set(false);
    if (!/^(https?:\/\/|mailto:)\S+$/i.test(address) || element === undefined) {
      return;
    }
    const range: Range | undefined = this.savedRange;
    const anchor: HTMLAnchorElement = document.createElement('a');
    anchor.href = address;
    if (range === undefined || range.collapsed || !element.contains(range.commonAncestorContainer)) {
      anchor.textContent = address;
      element.append(anchor);
    } else {
      anchor.append(range.extractContents());
      range.insertNode(anchor);
    }
    this.changed();
  }

  protected onLinkKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      // Enter adds the link rather than saving the event.
      event.preventDefault();
      this.addLink();
    } else if (event.key === 'Escape') {
      event.stopPropagation();
      this.isLinking.set(false);
    }
  }

  /** Pasted HTML goes through the safety rules before it lands; text lands as text. */
  protected onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const html: string = event.clipboardData?.getData('text/html') ?? '';
    const text: string = event.clipboardData?.getData('text/plain') ?? '';
    const safe: string = html !== '' ? this.notesHtml.sanitize(html) : this.notesHtml.fromText(text);
    this.insert(safe);
    this.changed();
  }

  protected async onClick(event: MouseEvent): Promise<void> {
    const target: EventTarget | null = event.target;
    const anchor: HTMLAnchorElement | null = target instanceof Element ? target.closest('a') : null;
    if (anchor === null) {
      return;
    }
    // A link in the notes never moves Orbit's window; it opens in the browser when asked.
    event.preventDefault();
    if (this.disabled() || event.metaKey || event.ctrlKey) {
      await this.open(anchor);
    }
  }

  private async open(anchor: HTMLAnchorElement): Promise<void> {
    const href: string = anchor.getAttribute('href') ?? '';
    if (/^https?:\/\//i.test(href)) {
      await this.bridge.app.openExternal({ url: href });
    }
  }

  private selectedRange(): Range | undefined {
    const element: HTMLElement | undefined = this.surface()?.nativeElement;
    const selection: Selection | null = document.getSelection();
    if (element === undefined || selection === null || selection.rangeCount === 0) {
      return undefined;
    }
    const range: Range = selection.getRangeAt(0);
    return element.contains(range.commonAncestorContainer) ? range : undefined;
  }

  protected changed(): void {
    const element: HTMLElement | undefined = this.surface()?.nativeElement;
    if (element !== undefined) {
      this.html.set(this.notesHtml.sanitize(element.innerHTML));
    }
  }

  private insert(html: string): void {
    const element: HTMLElement | undefined = this.surface()?.nativeElement;
    if (element === undefined) {
      return;
    }
    const template: HTMLTemplateElement = document.createElement('template');
    // Safe: sanitised just before, and a template's content is inert.
    template.innerHTML = html;
    const selection: Selection | null = document.getSelection();
    const range: Range | undefined =
      selection !== null &&
      selection.rangeCount > 0 &&
      element.contains(selection.getRangeAt(0).commonAncestorContainer)
        ? selection.getRangeAt(0)
        : undefined;
    if (range === undefined) {
      element.append(template.content);
      return;
    }
    range.deleteContents();
    range.insertNode(template.content);
    range.collapse(false);
  }
}
