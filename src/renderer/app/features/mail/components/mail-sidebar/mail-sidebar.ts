import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
} from '@angular/core';
import { Avatar } from '@pebble/components/avatar/avatar';
import { AvatarSize } from '@pebble/components/avatar/avatar-size';
import { Badge } from '@pebble/components/badge/badge';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import { List } from '@pebble/components/list/list';
import { ListItem } from '@pebble/components/list-item/list-item';
import { Intent } from '@pebble/core/intent';
import type { AccountId } from '@shared/accounts/account-id';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import type { MailFolder } from '@shared/mail/mail-folder';
import { MailFolderRole } from '@shared/mail/mail-folder-role';

import { MailboxKind } from '../../services/mailbox-kind';
import type { MailboxSelection } from '../../services/mailbox-selection';

const folderIcons: ReadonlyMap<MailFolderRole, string> = new Map<MailFolderRole, string>([
  [MailFolderRole.Inbox, 'inbox'],
  [MailFolderRole.Drafts, 'file-text'],
  [MailFolderRole.Sent, 'send'],
  [MailFolderRole.Archive, 'archive'],
  [MailFolderRole.All, 'archive'],
  [MailFolderRole.Junk, 'alert-octagon'],
  [MailFolderRole.Trash, 'trash'],
]);

/**
 * The mail screen's first column: a button to write a message, the unified inbox, then each
 * account with its folders and their unread counts.
 */
@Component({
  selector: 'app-mail-sidebar',
  imports: [Avatar, Badge, Button, Icon, List, ListItem],
  templateUrl: './mail-sidebar.html',
  styleUrl: './mail-sidebar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MailSidebar {
  public readonly accounts: InputSignal<ReadonlyArray<ConnectedAccount>> =
    input.required<ReadonlyArray<ConnectedAccount>>();
  public readonly folders: InputSignal<ReadonlyArray<MailFolder>> = input.required<ReadonlyArray<MailFolder>>();
  public readonly selection: InputSignal<MailboxSelection> = input.required<MailboxSelection>();
  public readonly isSearching: InputSignal<boolean> = input<boolean>(false);
  public readonly selectUnified: OutputEmitterRef<void> = output();
  public readonly selectFolder: OutputEmitterRef<MailFolder> = output<MailFolder>();
  public readonly compose: OutputEmitterRef<void> = output();

  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly small: AvatarSize = AvatarSize.Small;
  protected readonly primaryIntent: Intent = Intent.Primary;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly unifiedUnread: Signal<number> = computed<number>((): number =>
    this.folders()
      .filter((folder: MailFolder): boolean => folder.role === MailFolderRole.Inbox)
      .reduce((total: number, folder: MailFolder): number => total + folder.unreadCount, 0),
  );
  protected readonly isUnified: Signal<boolean> = computed<boolean>(
    (): boolean => !this.isSearching() && this.selection().kind === MailboxKind.Unified,
  );
  private readonly byAccount: Signal<ReadonlyMap<AccountId, ReadonlyArray<MailFolder>>> = computed<
    ReadonlyMap<AccountId, ReadonlyArray<MailFolder>>
  >((): ReadonlyMap<AccountId, ReadonlyArray<MailFolder>> => {
    const map: Map<AccountId, Array<MailFolder>> = new Map<AccountId, Array<MailFolder>>();
    for (const folder of this.folders()) {
      map.set(folder.accountId, [...(map.get(folder.accountId) ?? []), folder]);
    }
    return map;
  });

  protected foldersOf(account: ConnectedAccount): ReadonlyArray<MailFolder> {
    return this.byAccount().get(account.id) ?? [];
  }

  protected isSelected(folder: MailFolder): boolean {
    const selected: MailboxSelection = this.selection();
    return (
      !this.isSearching() &&
      selected.kind === MailboxKind.Folder &&
      selected.folder?.accountId === folder.accountId &&
      selected.folder.folderId === folder.id
    );
  }

  protected iconFor(folder: MailFolder): string {
    return folderIcons.get(folder.role) ?? 'folder';
  }
}
