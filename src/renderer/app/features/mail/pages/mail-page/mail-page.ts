import { Dialog, type DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  type OnInit,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, type ParamMap, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import { Icon } from '@pebble/components/icon/icon';
import { Notice } from '@pebble/components/notice/notice';
import { ScrollArea } from '@pebble/components/scroll-area/scroll-area';
import { Spinner } from '@pebble/components/spinner/spinner';
import { SplitPane } from '@pebble/components/split-pane/split-pane';
import { Switch } from '@pebble/components/switch/switch';
import { TextField } from '@pebble/components/text-field/text-field';
import { Intent } from '@pebble/core/intent';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { Account } from '@shared/accounts/account';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import { ComposeMode } from '@shared/mail/compose-mode';
import type { MailtoFields } from '@shared/web/mailto-fields';
import { parseMailtoUrl } from '@shared/web/parse-mailto-url';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { MailFolder } from '@shared/mail/mail-folder';
import { MailLinkKind } from '@shared/mail/mail-link-kind';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { firstValueFrom } from 'rxjs';

import { AssistantLauncher } from '../../../../shared/ui/assistant-launcher/assistant-launcher';
import { AppPath } from '../../../../app-path';
import { ComposeDialog } from '../../components/compose-dialog/compose-dialog';
import { MailSidebar } from '../../components/mail-sidebar/mail-sidebar';
import { MessageList } from '../../components/message-list/message-list';
import { ReadingPane } from '../../components/reading-pane/reading-pane';
import type { ComposeDialogData } from '../../services/compose-dialog-data';
import type { ComposeDraft } from '../../services/compose-draft';
import type { ComposeResult } from '../../services/compose-result';
import { createComposeDraft } from '../../services/create-compose-draft';
import { MailLinkOpener } from '../../services/mail-link-opener';
import { MailShortcut } from '../../services/mail-shortcut';
import { mailShortcutForKey } from '../../services/mail-shortcut-for-key';
import { MailStore } from '../../services/mail-store';
import type { SearchFormControls } from './search-form-controls';

/**
 * Mail: accounts and folders, the message list and the reading pane, side by side. Keyboard: J and
 * K move through the list, R, A and F reply, reply to all and forward, E archives, # deletes and C
 * writes a new message.
 */
@Component({
  selector: 'app-mail-page',
  imports: [
    AssistantLauncher,
    ReactiveFormsModule,
    RouterLink,
    Button,
    EmptyState,
    Icon,
    MailSidebar,
    MessageList,
    Notice,
    ReadingPane,
    ScrollArea,
    Spinner,
    SplitPane,
    Switch,
    TextField,
  ],
  templateUrl: './mail-page.html',
  styleUrl: './mail-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown)': 'onKeydown($event)',
  },
})
export class MailPage implements OnInit {
  protected readonly assistantPart: OrbitPartName = OrbitPartName.Mail;
  protected readonly sizes: WritableSignal<ReadonlyArray<number>> = signal<ReadonlyArray<number>>([232, 380]);
  protected readonly settingsPath: AppPath = AppPath.Settings;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly danger: Intent = Intent.Danger;
  protected readonly now: Date = new Date();
  protected readonly searchForm: FormGroup<SearchFormControls>;
  protected readonly isSearching: Signal<boolean>;
  protected readonly emptyHeading: Signal<string>;
  protected readonly modes: typeof ComposeMode = ComposeMode;

  public constructor(
    protected readonly store: MailStore,
    private readonly dialogs: PebbleDialog,
    private readonly dialog: Dialog,
    private readonly links: MailLinkOpener,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly destroyRef: DestroyRef,
    formBuilder: NonNullableFormBuilder,
  ) {
    this.searchForm = formBuilder.group<SearchFormControls>({ query: formBuilder.control<string>('') });
    this.isSearching = computed<boolean>((): boolean => store.query() !== '');
    this.emptyHeading = computed<string>((): string => (this.isSearching() ? 'No messages found' : 'Nothing here'));
  }

  public ngOnInit(): void {
    void this.startAndListen();
  }

  // File › New Message (and anything else) brings the user here with `compose=new`, and a link in
  // a web page with `mailto=` as well; the query is cleared at once so the same menu item works again.
  private async startAndListen(): Promise<void> {
    await this.store.start();
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params: ParamMap): void => {
      if (params.get('compose') === 'new') {
        const mailto: string | null = params.get('mailto');
        void this.router.navigate([], {
          queryParams: { compose: null, mailto: null },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
        void this.compose(ComposeMode.New, mailto === null ? undefined : parseMailtoUrl(mailto));
      }
    });
  }

  protected async search(): Promise<void> {
    await this.store.search(this.searchForm.controls.query.value);
  }

  protected async clearSearch(): Promise<void> {
    this.searchForm.controls.query.setValue('');
    await this.store.selectUnified();
  }

  protected async selectUnified(): Promise<void> {
    this.searchForm.controls.query.setValue('');
    await this.store.selectUnified();
  }

  protected async selectFolder(folder: MailFolder): Promise<void> {
    this.searchForm.controls.query.setValue('');
    await this.store.selectFolder(folder);
  }

  protected async open(message: MailMessageSummary): Promise<void> {
    await this.store.open(message);
  }

  protected async compose(mode: ComposeMode, link?: MailtoFields): Promise<void> {
    const message: MailMessage | undefined = mode === ComposeMode.New ? undefined : this.store.message();
    if (mode !== ComposeMode.New && message === undefined) {
      return;
    }
    const writable: ReadonlyArray<ConnectedAccount> = this.store
      .mailAccounts()
      .filter((account: ConnectedAccount): boolean => !account.needsSignIn);
    const account: Account | undefined =
      this.store.accountOf(message) ??
      writable.find(
        (candidate: ConnectedAccount): boolean => candidate.id === this.store.selection().folder?.accountId,
      );
    const draft: ComposeDraft = createComposeDraft(mode, message, account, writable[0]?.id);
    const data: ComposeDialogData = { draft: link === undefined ? draft : filledFrom(draft, link), accounts: writable };
    const ref: DialogRef<ComposeResult, ComposeDialog> = this.dialogs.open<
      ComposeResult,
      ComposeDialogData,
      ComposeDialog
    >(ComposeDialog, { data, label: 'Write a message', width: '44rem', disableClose: true });
    const result: ComposeResult | undefined = await firstValueFrom(ref.closed);
    if (result !== undefined) {
      await this.store.finishCompose(result);
    }
  }

  protected async openLink(url: string): Promise<void> {
    if ((await this.links.open(url)) === MailLinkKind.Mail) {
      await this.compose(ComposeMode.New, parseMailtoUrl(url));
    }
  }

  protected async saveAttachment(attachment: MailAttachment): Promise<void> {
    await this.store.saveAttachment(attachment);
  }

  protected async reconnect(account: ConnectedAccount): Promise<void> {
    await this.store.reconnect(account);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const target: EventTarget | null = event.target;
    const typing: boolean =
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLElement && target.isContentEditable);
    if (typing || this.dialog.openDialogs.length > 0) {
      return;
    }
    const shortcut: MailShortcut | undefined = mailShortcutForKey(event);
    if (shortcut !== undefined) {
      event.preventDefault();
      void this.run(shortcut);
    }
  }

  private async run(shortcut: MailShortcut): Promise<void> {
    switch (shortcut) {
      case MailShortcut.Next:
        await this.store.openNext();
        return;
      case MailShortcut.Previous:
        await this.store.openPrevious();
        return;
      case MailShortcut.Reply:
        await this.compose(ComposeMode.Reply);
        return;
      case MailShortcut.ReplyAll:
        await this.compose(ComposeMode.ReplyAll);
        return;
      case MailShortcut.Forward:
        await this.compose(ComposeMode.Forward);
        return;
      case MailShortcut.Archive:
        await this.store.archive();
        return;
      case MailShortcut.Delete:
        await this.store.remove();
        return;
      case MailShortcut.Compose:
        await this.compose(ComposeMode.New);
        return;
    }
  }
}

// A mailto link fills what it gives, leaving the rest (a signature, say) as the draft has it.
function filledFrom(draft: ComposeDraft, link: MailtoFields): ComposeDraft {
  return {
    ...draft,
    to: link.to === '' ? draft.to : link.to,
    cc: link.cc === '' ? draft.cc : link.cc,
    subject: link.subject === '' ? draft.subject : link.subject,
    body: link.body === '' ? draft.body : `${link.body}${draft.body === '' ? '' : `\n\n${draft.body}`}`,
  };
}
