import type { MailAttachmentId } from '@shared/mail/mail-attachment-id';
import type { AttachmentTransfer } from '../../services/attachment-transfer';
import { escapeHtml } from '@shared/mail/escape-html';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  input,
  type InputSignal,
  linkedSignal,
  signal,
  type WritableSignal,
  output,
  type OutputEmitterRef,
  type Signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Avatar } from '@pebble/components/avatar/avatar';
import { Badge } from '@pebble/components/badge/badge';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Chip } from '@pebble/components/chip/chip';
import { Icon } from '@pebble/components/icon/icon';
import { Notice } from '@pebble/components/notice/notice';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { Toolbar } from '@pebble/components/toolbar/toolbar';
import { Intent } from '@pebble/core/intent';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import { formatAddressList } from '@shared/mail/format-address-list';
import { linkifyText } from '@shared/mail/linkify-text';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import { MailBodyKind } from '@shared/mail/mail-body-kind';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { TextSegment } from '@shared/mail/text-segment';
import { TextSegmentKind } from '@shared/mail/text-segment-kind';

import { buildMailFrameDocument } from '../../services/build-mail-frame-document';
import { formatFileSize } from '../../services/format-file-size';
import { formatMailDate } from '../../services/format-mail-date';
import type { LabelChange } from '../../services/label-change';
import { MailHtmlSanitizer } from '../../services/mail-html-sanitizer';
import { PrefersDark } from '../../services/prefers-dark';
import type { QuotedText } from '../../services/quoted-text';
import { splitQuotedText } from '../../services/split-quoted-text';
import { meetingLinkLabel } from '../../services/meeting-link-label';
import type { SanitizedMail } from '../../services/sanitized-mail';
import { MailFrame } from '../mail-frame/mail-frame';

/**
 * The open message: what to do with it, who it is from and to, its meeting links and attachments,
 * and its body (HTML in a sandboxed frame with remote pictures held back, plain text as text).
 */
@Component({
  selector: 'app-reading-pane',
  imports: [ReactiveFormsModule, Avatar, Badge, Button, Chip, Icon, MailFrame, Notice, Select, Toolbar],
  templateUrl: './reading-pane.html',
  styleUrl: './reading-pane.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReadingPane {
  public readonly message: InputSignal<MailMessage> = input.required<MailMessage>();
  /** The message's whole conversation, oldest first, the user's own replies among them. */
  public readonly thread: InputSignal<ReadonlyArray<MailMessageSummary>> = input<ReadonlyArray<MailMessageSummary>>([]);
  /** Whether the user chose to show this message's pictures this time. */
  public readonly imagesShown: InputSignal<boolean> = input<boolean>(false);
  /** The message's own pictures, by content id, as `data:` addresses. */
  public readonly inlineImages: InputSignal<ReadonlyMap<string, string>> = input<ReadonlyMap<string, string>>(
    new Map<string, string>(),
  );
  public readonly now: InputSignal<Date> = input<Date>(new Date());
  /** The folders of the message's account, which name its labels (Gmail). */
  public readonly folders: InputSignal<ReadonlyArray<MailFolder>> = input<ReadonlyArray<MailFolder>>([]);
  /** Whether the message is a draft, which is carried on with rather than answered. */
  public readonly isDraft: InputSignal<boolean> = input<boolean>(false);
  public readonly editDraft: OutputEmitterRef<void> = output();

  public readonly reply: OutputEmitterRef<void> = output();
  public readonly replyAll: OutputEmitterRef<void> = output();
  public readonly forward: OutputEmitterRef<void> = output();
  public readonly archive: OutputEmitterRef<void> = output();
  public readonly remove: OutputEmitterRef<void> = output();
  public readonly toggleFlag: OutputEmitterRef<void> = output();
  public readonly markUnread: OutputEmitterRef<void> = output();
  public readonly showImages: OutputEmitterRef<void> = output();
  public readonly alwaysShowImages: OutputEmitterRef<void> = output();
  public readonly saveAttachment: OutputEmitterRef<MailAttachment> = output<MailAttachment>();
  public readonly saveAttachmentAs: OutputEmitterRef<MailAttachment> = output<MailAttachment>();
  public readonly openAttachment: OutputEmitterRef<MailAttachment> = output<MailAttachment>();
  public readonly saveAllAttachments: OutputEmitterRef<void> = output();
  public readonly previewAttachment: OutputEmitterRef<MailAttachment> = output<MailAttachment>();
  /** The user pressed on an attachment, which may be about to be dragged out. */
  public readonly pressAttachment: OutputEmitterRef<MailAttachment> = output<MailAttachment>();
  public readonly dragAttachment: OutputEmitterRef<MailAttachment> = output<MailAttachment>();
  public readonly cancelTransfer: OutputEmitterRef<MailAttachment> = output<MailAttachment>();
  /** Attachments being fetched, with how far each has got. */
  public readonly transfers: InputSignal<ReadonlyMap<MailAttachmentId, AttachmentTransfer>> = input<
    ReadonlyMap<MailAttachmentId, AttachmentTransfer>
  >(new Map<MailAttachmentId, AttachmentTransfer>());
  public readonly addToCalendar: OutputEmitterRef<void> = output();
  /** The user answered the attached invitation; the pane says this sends a reply. */
  public readonly answerInvitation: OutputEmitterRef<InvitationResponse> = output<InvitationResponse>();
  public readonly createTodo: OutputEmitterRef<void> = output();
  /** Make a calendar event from the message, in the calendar's event window. */
  public readonly newEvent: OutputEmitterRef<void> = output();
  public readonly saveToNotes: OutputEmitterRef<void> = output();
  public readonly openLink: OutputEmitterRef<string> = output<string>();
  public readonly openMessage: OutputEmitterRef<MailMessageSummary> = output<MailMessageSummary>();
  public readonly keyPressed: OutputEmitterRef<KeyboardEvent> = output<KeyboardEvent>();
  public readonly labelChange: OutputEmitterRef<LabelChange> = output<LabelChange>();
  /** Print the message: the document to print. */
  public readonly printMessage: OutputEmitterRef<string> = output<string>();
  /** Keep the message as a PDF: the document to print to it. */
  public readonly savePdf: OutputEmitterRef<string> = output<string>();
  public readonly viewSource: OutputEmitterRef<void> = output();
  public readonly unsubscribe: OutputEmitterRef<void> = output();
  /** Whether the message's account keeps rules Orbit can add a block to (Outlook, Gmail). */
  public readonly canBlockSender: InputSignal<boolean> = input<boolean>(false);
  public readonly blockSender: OutputEmitterRef<void> = output();
  public readonly canReportPhishing: InputSignal<boolean> = input<boolean>(false);
  public readonly reportPhishing: OutputEmitterRef<void> = output();
  public readonly snooze: OutputEmitterRef<void> = output();
  public readonly togglePin: OutputEmitterRef<void> = output();
  /** Whether the message is pinned to the top of the list. */
  public readonly isPinned: InputSignal<boolean> = input<boolean>(false);

  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly info: Intent = Intent.Info;
  protected readonly link: TextSegmentKind = TextSegmentKind.Link;
  protected readonly responses: typeof InvitationResponse = InvitationResponse;

  protected readonly imagesAllowed: Signal<boolean> = computed<boolean>(
    (): boolean => this.message().remoteImagesAllowed || this.imagesShown(),
  );
  protected readonly sanitized: Signal<SanitizedMail | undefined> = computed<SanitizedMail | undefined>(
    (): SanitizedMail | undefined => {
      const message: MailMessage = this.message();
      return message.body.kind === MailBodyKind.Html
        ? this.sanitizer.sanitize(message.body.content, this.imagesAllowed(), this.inlineImages())
        : undefined;
    },
  );
  /** How large the message shows, from half to twice its size; kept from message to message. */
  protected readonly zoom: WritableSignal<number> = signal<number>(1);
  protected readonly zoomPercent: Signal<string> = computed<string>(
    (): string => `${String(Math.round(this.zoom() * 100))}%`,
  );
  /** The user asked to see this message's own colours rather than dark ones. */
  protected readonly isOriginalShown: WritableSignal<boolean> = linkedSignal<string, boolean>({
    source: (): string => this.message().id,
    computation: (): boolean => false,
  });
  /** In dark mode a plain message can show in dark colours; a designed one shows as designed. */
  protected readonly canShowDark: Signal<boolean> = computed<boolean>(
    (): boolean => this.prefersDark.isDark() && this.sanitized()?.isDesigned === false,
  );
  protected readonly isDarkShown: Signal<boolean> = computed<boolean>(
    (): boolean => this.canShowDark() && !this.isOriginalShown(),
  );
  protected readonly frameDocument: Signal<string | undefined> = computed<string | undefined>(
    (): string | undefined => {
      const sanitized: SanitizedMail | undefined = this.sanitized();
      return sanitized === undefined
        ? undefined
        : buildMailFrameDocument(sanitized, this.imagesAllowed(), { isDark: this.isDarkShown(), zoom: this.zoom() });
    },
  );
  /**
   * The message as it prints: its subject, sender, recipients and date above its body, all escaped,
   * in the same sanitised document the frame shows (as sent, not dark).
   */
  protected readonly printable: Signal<string> = computed<string>((): string => {
    const message: MailMessage = this.message();
    const heading: string = [
      `<h2>${escapeHtml(message.subject || '(no subject)')}</h2>`,
      `<p>From: ${escapeHtml(formatAddressList([message.from]))}<br>`,
      `To: ${escapeHtml(formatAddressList(message.to))}<br>`,
      `${escapeHtml(this.received())}</p><hr>`,
    ].join('');
    const sanitized: SanitizedMail | undefined = this.sanitized();
    return buildMailFrameDocument(
      {
        body: heading + (sanitized?.body ?? `<pre>${escapeHtml(message.body.content)}</pre>`),
        styles: sanitized?.styles ?? '',
        blockedImages: 0,
        isDesigned: true,
      },
      this.imagesAllowed(),
    );
  });

  /** A plain-text message, split where the earlier messages it quotes begin. */
  protected readonly quotedText: Signal<QuotedText> = computed<QuotedText>((): QuotedText =>
    this.message().body.kind === MailBodyKind.Text
      ? splitQuotedText(this.message().body.content)
      : { main: '', quoted: '' },
  );
  protected readonly isQuoteShown: WritableSignal<boolean> = linkedSignal<string, boolean>({
    source: (): string => this.message().id,
    computation: (): boolean => false,
  });
  protected readonly quotedSegments: Signal<ReadonlyArray<TextSegment>> = computed<ReadonlyArray<TextSegment>>(
    (): ReadonlyArray<TextSegment> => linkifyText(this.quotedText().quoted),
  );
  protected readonly blockedImages: Signal<number> = computed<number>((): number =>
    this.imagesAllowed() ? 0 : (this.sanitized()?.blockedImages ?? 0),
  );
  protected readonly segments: Signal<ReadonlyArray<TextSegment>> = computed<ReadonlyArray<TextSegment>>(
    (): ReadonlyArray<TextSegment> =>
      this.message().body.kind === MailBodyKind.Text ? linkifyText(this.quotedText().main) : [],
  );
  protected readonly files: Signal<ReadonlyArray<MailAttachment>> = computed<ReadonlyArray<MailAttachment>>(
    (): ReadonlyArray<MailAttachment> =>
      this.message().attachments.filter((attachment: MailAttachment): boolean => !attachment.isInline),
  );
  protected readonly others: Signal<ReadonlyArray<MailMessageSummary>> = computed<ReadonlyArray<MailMessageSummary>>(
    (): ReadonlyArray<MailMessageSummary> => this.thread(),
  );
  protected readonly sender: Signal<string> = computed<string>((): string => {
    const from: MailMessage['from'] = this.message().from;
    return from.name === '' ? from.address : from.name;
  });
  protected readonly to: Signal<string> = computed<string>((): string => formatAddressList(this.message().to));
  protected readonly cc: Signal<string> = computed<string>((): string => formatAddressList(this.message().cc));
  protected readonly received: Signal<string> = computed<string>((): string =>
    new Date(this.message().receivedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }),
  );

  /** Whether the account files messages under labels, so they are shown and can be changed. */
  protected readonly isLabelled: Signal<boolean> = computed<boolean>(
    (): boolean => this.message().labelIds !== undefined,
  );
  /** The message's labels, All Mail aside (every message is in it). */
  protected readonly labels: Signal<ReadonlyArray<MailFolder>> = computed<ReadonlyArray<MailFolder>>(
    (): ReadonlyArray<MailFolder> => {
      const applied: ReadonlyArray<MailFolderId> = this.message().labelIds ?? [];
      return this.folders().filter(
        (folder: MailFolder): boolean => applied.includes(folder.id) && folder.role !== MailFolderRole.All,
      );
    },
  );
  protected readonly labelOptions: Signal<ReadonlyArray<SelectOption>> = computed<ReadonlyArray<SelectOption>>(
    (): ReadonlyArray<SelectOption> => {
      const applied: ReadonlyArray<MailFolderId> = this.message().labelIds ?? [];
      return this.folders()
        .filter((folder: MailFolder): boolean => folder.role === MailFolderRole.Other && !applied.includes(folder.id))
        .map((folder: MailFolder): SelectOption => ({ value: folder.id, label: folder.name }));
    },
  );
  protected readonly newLabel: FormControl<string> = new FormControl<string>('', { nonNullable: true });

  public constructor(
    private readonly sanitizer: MailHtmlSanitizer,
    private readonly prefersDark: PrefersDark,
    destroyRef: DestroyRef,
  ) {
    this.newLabel.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe((value: string): void => {
      const folder: MailFolder | undefined = this.folders().find(
        (candidate: MailFolder): boolean => candidate.id === value,
      );
      if (folder !== undefined) {
        this.labelChange.emit({ folderId: folder.id, isApplied: true });
        this.newLabel.setValue('', { emitEvent: false });
      }
    });
  }

  // The window drags the file itself, once it is fetched, so the page's own drag doesn't start.
  protected onAttachmentDrag(event: DragEvent, file: MailAttachment): void {
    event.preventDefault();
    this.dragAttachment.emit(file);
  }

  protected zoomBy(step: number): void {
    this.zoom.set(Math.min(2, Math.max(0.5, Math.round((this.zoom() + step) * 10) / 10)));
  }

  /** Only the user's own labels come off here; the inbox comes off by archiving. */
  protected isRemovable(folder: MailFolder): boolean {
    return folder.role === MailFolderRole.Other;
  }

  protected removeLabel(folder: MailFolder): void {
    this.labelChange.emit({ folderId: folder.id, isApplied: false });
  }

  protected meetingLabel(link: string): string {
    return meetingLinkLabel(link);
  }

  protected sizeOf(attachment: MailAttachment): string {
    return formatFileSize(attachment.size);
  }

  protected whenOf(message: MailMessageSummary): string {
    return formatMailDate(message.receivedAt, this.now());
  }

  protected nameOf(message: MailMessageSummary): string {
    return message.from.name === '' ? message.from.address : message.from.name;
  }

  protected isOpen(message: MailMessageSummary): boolean {
    return message.id === this.message().id;
  }
}
