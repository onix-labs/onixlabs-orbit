import type { MailFolder } from '@shared/mail/mail-folder';

import type { FolderNode } from './folder-node';

/** Deeper than this, a folder is shown at this depth (and a loop in bad data ends). */
const deepest: number = 16;

/**
 * An account's folders in tree order: each folder followed by the folders inside it, at every
 * level, keeping the service's order among siblings. A folder whose parent isn't listed sits at
 * the top.
 * @param folders One account's folders, in the service's order.
 * @returns Returns the folders, each with its depth and path.
 */
export function folderTree(folders: ReadonlyArray<MailFolder>): ReadonlyArray<FolderNode> {
  const ids: ReadonlySet<string> = new Set<string>(folders.map((folder: MailFolder): string => folder.id));
  const children: Map<string, Array<MailFolder>> = new Map<string, Array<MailFolder>>();
  const roots: Array<MailFolder> = [];
  for (const folder of folders) {
    if (folder.parentId !== undefined && folder.parentId !== folder.id && ids.has(folder.parentId)) {
      children.set(folder.parentId, [...(children.get(folder.parentId) ?? []), folder]);
    } else {
      roots.push(folder);
    }
  }
  const nodes: Array<FolderNode> = [];
  const placed: Set<string> = new Set<string>();
  const place: (folder: MailFolder, depth: number, parentPath: string | undefined) => void = (
    folder: MailFolder,
    depth: number,
    parentPath: string | undefined,
  ): void => {
    if (placed.has(folder.id)) {
      return;
    }
    placed.add(folder.id);
    const inside: ReadonlyArray<MailFolder> = children.get(folder.id) ?? [];
    const path: string = parentPath === undefined ? folder.name : `${parentPath} / ${folder.name}`;
    nodes.push({ folder, depth: Math.min(depth, deepest), path, hasChildren: inside.length > 0 });
    for (const child of inside) {
      place(child, depth + 1, path);
    }
  };
  for (const root of roots) {
    place(root, 0, undefined);
  }
  // Folders only reachable through a loop are shown at the top rather than lost.
  for (const folder of folders) {
    place(folder, 0, undefined);
  }
  return nodes;
}
