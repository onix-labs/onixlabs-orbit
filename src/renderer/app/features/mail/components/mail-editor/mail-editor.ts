import {
  type AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  forwardRef,
  input,
  type InputSignal,
  model,
  type ModelSignal,
  output,
  type OutputEmitterRef,
  signal,
  viewChild,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import { ValueControl } from '@pebble/core/value-control';

import type { StagedAttachment } from '@shared/mail/staged-attachment';

import { htmlToMailMarkdown } from '../../services/html-to-mail-markdown';
import type { InlineImageStager } from '../../services/inline-image-stager';
import { isInlineImageType } from '../../services/is-inline-image-type';
import { mailEditorHtml } from '../../services/mail-editor-html';
import { pastedContent } from '../../services/pasted-content';
import type { EditorCommand } from './editor-command';
import { EditorCommands } from './editor-commands';
import { EditorShortcut } from './editor-shortcut';
import { editorShortcutFor } from './editor-shortcut-for';

/**
 * Writes a message with its formatting showing as it is typed: bold, italic, lists, quotes and
 * links, from the toolbar or the usual shortcuts (⌘B, ⌘I, ⌘K, ⇧⌘7, ⇧⌘8, ⇧⌘9). Its value is
 * Markdown, which is what is sent, so nothing but that formatting can reach a message; pasted HTML
 * is cleaned to it. Pasted files go to `filesPasted` instead.
 */
@Component({
  selector: 'app-mail-editor',
  imports: [Button, Icon],
  templateUrl: './mail-editor.html',
  styleUrl: './mail-editor.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef((): typeof MailEditor => MailEditor), multi: true },
  ],
})
export class MailEditor extends ValueControl<string> implements AfterViewInit {
  public readonly value: ModelSignal<string> = model<string>('');
  public readonly label: InputSignal<string> = input<string>('Message');
  public readonly filesPasted: OutputEmitterRef<ReadonlyArray<File>> = output<ReadonlyArray<File>>();
  /** Takes pictures pasted or dropped in, to show inside the message; without it they go as files. */
  public readonly pictureStager: InputSignal<InlineImageStager | undefined> = input<InlineImageStager | undefined>(
    undefined,
  );
  /** Why the last picture couldn't be added, in plain words. */
  protected readonly pictureProblem: WritableSignal<string | undefined> = signal<string | undefined>(undefined);

  protected readonly emptyValue: string = '';
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly isLinking: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly linkProblem: WritableSignal<string | undefined> = signal<string | undefined>(undefined);

  private readonly surface: Signal<ElementRef<HTMLDivElement> | undefined> =
    viewChild<ElementRef<HTMLDivElement>>('surface');
  private savedRange: Range | undefined = undefined;
  /** The pictures added, by staged id, and the local copies they show from. */
  private readonly pictures: Map<string, string> = new Map<string, string>();

  public constructor(destroyRef: DestroyRef) {
    super();
    destroyRef.onDestroy((): void => {
      for (const local of this.pictures.values()) {
        URL.revokeObjectURL(local);
      }
    });
  }

  public override writeValue(value: string | null | undefined): void {
    super.writeValue(value);
    this.draw();
  }

  public ngAfterViewInit(): void {
    this.draw();
  }

  protected onInput(): void {
    const element: HTMLDivElement | undefined = this.element();
    if (element !== undefined) {
      this.update(htmlToMailMarkdown(element));
    }
  }

  protected onBlur(): void {
    this.markTouched();
  }

  protected bold(): void {
    this.run((commands: EditorCommands): void => {
      commands.toggleInline('STRONG');
    });
  }

  protected italic(): void {
    this.run((commands: EditorCommands): void => {
      commands.toggleInline('EM');
    });
  }

  protected bulleted(): void {
    this.run((commands: EditorCommands): void => {
      commands.toggleList('UL');
    });
  }

  protected numbered(): void {
    this.run((commands: EditorCommands): void => {
      commands.toggleList('OL');
    });
  }

  protected quote(): void {
    this.run((commands: EditorCommands): void => {
      commands.toggleQuote();
    });
  }

  /** Keeps where the link goes while its address is typed in the field that opens. */
  protected startLink(): void {
    const element: HTMLDivElement | undefined = this.element();
    this.savedRange = element === undefined ? undefined : this.commands(element).range()?.cloneRange();
    this.linkProblem.set(undefined);
    this.isLinking.set(true);
  }

  protected addLink(address: string): void {
    const element: HTMLDivElement | undefined = this.element();
    const added: boolean =
      element !== undefined && this.commands(element).link(address.trim(), this.savedRange ?? undefined);
    if (!added) {
      this.linkProblem.set('A link is a web address (https://…) or an email address (mailto:…).');
      return;
    }
    this.isLinking.set(false);
    this.onInput();
  }

  protected cancelLink(): void {
    this.isLinking.set(false);
    this.element()?.focus();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!(event.metaKey || event.ctrlKey) || event.altKey) {
      return;
    }
    const shortcut: EditorShortcut | undefined = editorShortcutFor(event);
    if (shortcut === undefined) {
      return;
    }
    event.preventDefault();
    switch (shortcut) {
      case EditorShortcut.Bold:
        this.bold();
        return;
      case EditorShortcut.Italic:
        this.italic();
        return;
      case EditorShortcut.Link:
        this.startLink();
        return;
      case EditorShortcut.Numbered:
        this.numbered();
        return;
      case EditorShortcut.Bulleted:
        this.bulleted();
        return;
      case EditorShortcut.Quote:
        this.quote();
        return;
    }
  }

  protected onPaste(event: ClipboardEvent): void {
    const data: DataTransfer | null = event.clipboardData;
    if (data === null) {
      return;
    }
    event.preventDefault();
    const files: ReadonlyArray<File> = Array.from(data.files);
    if (files.length > 0) {
      void this.takeFiles(files);
      return;
    }
    const element: HTMLDivElement | undefined = this.element();
    if (element === undefined) {
      return;
    }
    this.commands(element).insert(
      pastedContent(element.ownerDocument, data.getData('text/html'), data.getData('text/plain')),
    );
    this.onInput();
  }

  protected allowDrop(event: DragEvent): void {
    if (event.dataTransfer?.types.includes('Files') === true) {
      event.preventDefault();
    }
  }

  protected async onDrop(event: DragEvent): Promise<void> {
    const files: ReadonlyArray<File> = Array.from(event.dataTransfer?.files ?? []);
    if (files.length > 0) {
      // The compose window takes files dropped elsewhere; here, pictures go into the message.
      event.preventDefault();
      event.stopPropagation();
      await this.takeFiles(files);
    }
  }

  // Pictures go inside the message where the caret is; anything else goes as a file.
  private async takeFiles(files: ReadonlyArray<File>): Promise<void> {
    const stager: InlineImageStager | undefined = this.pictureStager();
    const pictures: ReadonlyArray<File> =
      stager === undefined ? [] : files.filter((file: File): boolean => isInlineImageType(file.type));
    const others: ReadonlyArray<File> = files.filter((file: File): boolean => !pictures.includes(file));
    if (others.length > 0) {
      this.filesPasted.emit(others);
    }
    this.pictureProblem.set(undefined);
    for (const picture of pictures) {
      await this.insertPicture(picture, stager);
    }
  }

  private async insertPicture(file: File, stager: InlineImageStager | undefined): Promise<void> {
    const element: HTMLDivElement | undefined = this.element();
    if (stager === undefined || element === undefined) {
      return;
    }
    let staged: StagedAttachment;
    try {
      staged = await stager.stageAttachment(file);
    } catch {
      this.pictureProblem.set(`Orbit could not add the picture ${file.name}.`);
      return;
    }
    const local: string = URL.createObjectURL(file);
    this.pictures.set(staged.id, local);
    const image: HTMLImageElement = element.ownerDocument.createElement('img');
    image.src = local;
    image.alt = staged.name;
    image.setAttribute('data-inline-id', staged.id);
    const fragment: DocumentFragment = element.ownerDocument.createDocumentFragment();
    fragment.appendChild(image);
    this.commands(element).insert(fragment);
    this.onInput();
  }

  private run(command: EditorCommand): void {
    const element: HTMLDivElement | undefined = this.element();
    if (element === undefined) {
      return;
    }
    const commands: EditorCommands = this.commands(element);
    // Focusing moves the caret, so only when the selection has left the editor.
    if (commands.range() === undefined) {
      element.focus();
    }
    command(commands);
    this.onInput();
  }

  private commands(element: HTMLDivElement): EditorCommands {
    return new EditorCommands(element);
  }

  private element(): HTMLDivElement | undefined {
    return this.surface()?.nativeElement;
  }

  // Draws the value in the editor unless it already holds it, so typing never moves the caret.
  // Before the view exists there is nothing to draw in; ngAfterViewInit draws it then.
  private draw(): void {
    const element: HTMLDivElement | undefined = this.element();
    if (element !== undefined && htmlToMailMarkdown(element) !== this.value()) {
      element.innerHTML = mailEditorHtml(this.value(), this.pictures);
    }
  }
}
