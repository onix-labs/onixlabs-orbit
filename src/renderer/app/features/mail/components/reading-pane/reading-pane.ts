import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  input,
  type InputSignal,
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
import type { MailConversation } from '@shared/mail/mail-conversation';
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
  public readonly conversation: InputSignal<MailConversation | undefined> = input<MailConversation | undefined>(
    undefined,
  );
  /** Whether the user chose to show this message's pictures this time. */
  public readonly imagesShown: InputSignal<boolean> = input<boolean>(false);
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
  public readonly addToCalendar: OutputEmitterRef<void> = output();
  /** The user answered the attached invitation; the pane says this sends a reply. */
  public readonly answerInvitation: OutputEmitterRef<InvitationResponse> = output<InvitationResponse>();
  public readonly createTodo: OutputEmitterRef<void> = output();
  public readonly saveToNotes: OutputEmitterRef<void> = output();
  public readonly openLink: OutputEmitterRef<string> = output<string>();
  public readonly openMessage: OutputEmitterRef<MailMessageSummary> = output<MailMessageSummary>();
  public readonly keyPressed: OutputEmitterRef<KeyboardEvent> = output<KeyboardEvent>();
  public readonly labelChange: OutputEmitterRef<LabelChange> = output<LabelChange>();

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
        ? this.sanitizer.sanitize(message.body.content, this.imagesAllowed())
        : undefined;
    },
  );
  protected readonly frameDocument: Signal<string | undefined> = computed<string | undefined>(
    (): string | undefined => {
      const sanitized: SanitizedMail | undefined = this.sanitized();
      return sanitized === undefined ? undefined : buildMailFrameDocument(sanitized, this.imagesAllowed());
    },
  );
  protected readonly blockedImages: Signal<number> = computed<number>((): number =>
    this.imagesAllowed() ? 0 : (this.sanitized()?.blockedImages ?? 0),
  );
  protected readonly segments: Signal<ReadonlyArray<TextSegment>> = computed<ReadonlyArray<TextSegment>>(
    (): ReadonlyArray<TextSegment> =>
      this.message().body.kind === MailBodyKind.Text ? linkifyText(this.message().body.content) : [],
  );
  protected readonly files: Signal<ReadonlyArray<MailAttachment>> = computed<ReadonlyArray<MailAttachment>>(
    (): ReadonlyArray<MailAttachment> =>
      this.message().attachments.filter((attachment: MailAttachment): boolean => !attachment.isInline),
  );
  protected readonly others: Signal<ReadonlyArray<MailMessageSummary>> = computed<ReadonlyArray<MailMessageSummary>>(
    (): ReadonlyArray<MailMessageSummary> => this.conversation()?.messages ?? [],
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
