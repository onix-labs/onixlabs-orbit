import { pretendAccount } from '@shared/accounts/pretend-account';
import type { MailFolder } from '@shared/mail/mail-folder';
import { mailFolderIdSchema } from '@shared/mail/mail-folder-id-schema';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import { describe, expect, it } from 'vitest';

import type { FolderNode } from './folder-node';
import { folderTree } from './folder-tree';

function folder(id: string, name: string, parent?: string): MailFolder {
  return {
    accountId: pretendAccount.id,
    id: mailFolderIdSchema.parse(id),
    name,
    role: MailFolderRole.Other,
    unreadCount: 0,
    totalCount: 0,
    ...(parent === undefined ? {} : { parentId: mailFolderIdSchema.parse(parent) }),
  };
}

describe('folderTree', (): void => {
  it('puts each folder after its parent, at every level', (): void => {
    const nodes: ReadonlyArray<FolderNode> = folderTree([
      folder('r', 'Releases', 'o'),
      folder('p', 'Projects'),
      folder('o', 'Orbit', 'p'),
      folder('x', 'Receipts'),
    ]);
    expect(nodes.map((node: FolderNode): string => `${String(node.depth)}:${node.path}`)).toEqual([
      '0:Projects',
      '1:Projects / Orbit',
      '2:Projects / Orbit / Releases',
      '0:Receipts',
    ]);
    expect(nodes[0]?.hasChildren).toBe(true);
    expect(nodes[3]?.hasChildren).toBe(false);
  });

  it('shows folders whose parents loop or are missing, rather than losing them', (): void => {
    const nodes: ReadonlyArray<FolderNode> = folderTree([
      folder('a', 'A', 'b'),
      folder('b', 'B', 'a'),
      folder('c', 'C', 'gone'),
    ]);
    expect(nodes.map((node: FolderNode): string => node.folder.name).sort()).toEqual(['A', 'B', 'C']);
  });
});
