import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
  signal,
  type WritableSignal,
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
import { draggedMailType } from '../message-list/dragged-mail-type';
import type { FolderNode } from '../../services/folder-node';
import { folderTree } from '../../services/folder-tree';

/** Where folded folders are kept between launches. */
const foldedKey: string = 'orbit.mail.foldedFolders';

// What was folded last time; anything unreadable starts with every folder open.
function readFolded(): ReadonlySet<string> {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(foldedKey) ?? '[]');
    return new Set<string>(
      Array.isArray(kept) ? kept.filter((key: unknown): key is string => typeof key === 'string').slice(0, 1000) : [],
    );
  } catch {
    return new Set<string>();
  }
}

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
  /** Message rows were dropped on a folder, to move them there. */
  public readonly dropOnFolder: OutputEmitterRef<MailFolder> = output<MailFolder>();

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

  /** Folders folded shut, by account and id; kept on this computer. */
  protected readonly folded: WritableSignal<ReadonlySet<string>> = signal<ReadonlySet<string>>(readFolded());

  /** The folder a dragged message is over, to show where it would land. */
  protected readonly dropTarget: WritableSignal<string | undefined> = signal<string | undefined>(undefined);

  // Only Orbit's own message rows can be dropped; files and text from elsewhere are refused.
  protected onDragOver(event: DragEvent, folder: MailFolder): void {
    if (!this.canTake(folder) || event.dataTransfer?.types.includes(draggedMailType) !== true) {
      return;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    this.dropTarget.set(this.targetKey(folder));
  }

  protected onDragLeave(folder: MailFolder): void {
    if (this.dropTarget() === this.targetKey(folder)) {
      this.dropTarget.set(undefined);
    }
  }

  protected onDrop(event: DragEvent, folder: MailFolder): void {
    this.dropTarget.set(undefined);
    if (!this.canTake(folder) || event.dataTransfer?.types.includes(draggedMailType) !== true) {
      return;
    }
    event.preventDefault();
    this.dropOnFolder.emit(folder);
  }

  protected isDropTarget(folder: MailFolder): boolean {
    return this.dropTarget() === this.targetKey(folder);
  }

  /** An account's folders as a tree, without the folders inside folded ones. */
  protected nodesOf(account: ConnectedAccount): ReadonlyArray<FolderNode> {
    const folded: ReadonlySet<string> = this.folded();
    const shown: Array<FolderNode> = [];
    let hiddenBelow: number | undefined = undefined;
    for (const node of folderTree(this.byAccount().get(account.id) ?? [])) {
      if (hiddenBelow !== undefined && node.depth > hiddenBelow) {
        continue;
      }
      hiddenBelow = folded.has(this.targetKey(node.folder)) ? node.depth : undefined;
      shown.push(node);
    }
    return shown;
  }

  protected isFolded(folder: MailFolder): boolean {
    return this.folded().has(this.targetKey(folder));
  }

  protected toggleFolded(event: Event, folder: MailFolder): void {
    event.stopPropagation();
    this.setFolded(folder, !this.isFolded(folder));
  }

  // Left folds a folder shut and Right opens it, as in a file list.
  protected onFolderKey(event: KeyboardEvent, node: FolderNode): void {
    if (!node.hasChildren || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) {
      return;
    }
    event.preventDefault();
    this.setFolded(node.folder, event.key === 'ArrowLeft');
  }

  private setFolded(folder: MailFolder, isFolded: boolean): void {
    const next: Set<string> = new Set<string>(this.folded());
    if (isFolded) {
      next.add(this.targetKey(folder));
    } else {
      next.delete(this.targetKey(folder));
    }
    this.folded.set(next);
    try {
      localStorage.setItem(foldedKey, JSON.stringify([...next]));
    } catch {
      // Folding still works for now when it can't be kept.
    }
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

  // Drafts hold the user's own unsent mail, and All Mail is not a place to file into.
  private canTake(folder: MailFolder): boolean {
    return folder.role !== MailFolderRole.Drafts && folder.role !== MailFolderRole.All;
  }

  private targetKey(folder: MailFolder): string {
    return `${folder.accountId}/${folder.id}`;
  }

  protected iconFor(folder: MailFolder): string {
    return folderIcons.get(folder.role) ?? 'folder';
  }
}
