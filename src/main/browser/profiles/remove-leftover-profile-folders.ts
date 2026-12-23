import { readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';

const profileFolder: RegExp = /^browser-([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;

/**
 * Deletes the folders of profiles that were deleted. Chromium holds a profile's folder open until
 * Orbit quits, so deleting a profile empties it, and the next start removes what is left. Only
 * folders named as a profile's are touched: docked apps' and the first profile's never are.
 * @param partitions The folder Chromium keeps sessions in.
 * @param kept The ids of the profiles there are.
 */
export async function removeLeftoverProfileFolders(partitions: string, kept: ReadonlySet<string>): Promise<void> {
  let names: ReadonlyArray<string>;
  try {
    names = await readdir(partitions);
  } catch {
    // Nothing has been kept yet.
    return;
  }
  for (const name of names) {
    const id: string | undefined = profileFolder.exec(name)?.[1];
    if (id !== undefined && !kept.has(id)) {
      await rm(join(partitions, name), { recursive: true, force: true });
    }
  }
}
