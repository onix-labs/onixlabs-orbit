import { readFile, stat } from 'node:fs/promises';

import type { PasswordImportResult } from '@shared/browser/password-import-result';
import type { PasswordReveal } from '@shared/browser/password-reveal';
import type { SavedLogin } from '@shared/browser/saved-login';
import type { SavedLoginChange } from '@shared/browser/saved-login-change';
import type { SavedLoginRequest } from '@shared/browser/saved-login-request';
import {
  changeSavedLoginContract,
  importPasswordsContract,
  listSavedLoginsContract,
  removeSavedLoginContract,
  revealSavedLoginContract,
} from '@shared/ipc/contracts/saved-login-contracts';

import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { AppLogger } from '../../logging/app-logger';
import type { FileChooser } from '../bookmarks/file-chooser';
import type { LoginStore } from './login-store';
import { type PasswordCsv, parsePasswordCsv } from './parse-password-csv';
import type { UserCheck } from './user-check';

/** The largest passwords file read. */
const mostFileBytes: number = 20 * 1024 * 1024;

/**
 * Settings › Browser › Passwords: the saved sign-ins, showing one's password after Touch ID,
 * changing and deleting them, and importing a passwords file. Only Orbit's own window asks; web
 * pages have no way to these.
 */
export class PasswordHandlers {
  public constructor(
    private readonly store: LoginStore,
    private readonly userCheck: UserCheck,
    private readonly files: FileChooser,
    private readonly logger: AppLogger,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(listSavedLoginsContract, async (): Promise<ReadonlyArray<SavedLogin>> => this.store.list());
    registry.handle(revealSavedLoginContract, async (request: SavedLoginRequest): Promise<PasswordReveal> =>
      this.reveal(request.id),
    );
    registry.handle(changeSavedLoginContract, async (change: SavedLoginChange): Promise<ReadonlyArray<SavedLogin>> => {
      await this.store.change(change.id, change.username, change.password);
      return this.store.list();
    });
    registry.handle(
      removeSavedLoginContract,
      async (request: SavedLoginRequest): Promise<ReadonlyArray<SavedLogin>> => {
        await this.store.remove(request.id);
        return this.store.list();
      },
    );
    registry.handle(importPasswordsContract, async (): Promise<PasswordImportResult> => this.import());
  }

  private async reveal(id: string): Promise<PasswordReveal> {
    if (!this.userCheck.isAvailable()) {
      return { refusal: 'Orbit shows saved passwords only after Touch ID, which isn’t set up on this computer.' };
    }
    const login: SavedLogin | undefined = await this.store.find(id);
    if (login === undefined) {
      return { refusal: 'That sign-in isn’t saved any more.' };
    }
    if (!(await this.userCheck.confirm(`show the saved password for ${new URL(login.origin).host}`))) {
      return { refusal: 'Not shown: Touch ID didn’t confirm it was you.' };
    }
    const password: string | undefined = await this.store.password(id);
    return password === undefined ? { refusal: 'Orbit couldn’t read that password.' } : { password };
  }

  private async import(): Promise<PasswordImportResult> {
    const path: string | undefined = await this.files.chooseToOpen('Import Passwords', ['csv'], 'Passwords file');
    if (path === undefined) {
      return { isCancelled: true, imported: 0, skipped: 0 };
    }
    if ((await stat(path)).size > mostFileBytes) {
      throw new Error('That file is too large to be a passwords file.');
    }
    const file: PasswordCsv = parsePasswordCsv(await readFile(path, 'utf8'));
    let imported: number = 0;
    for (const login of file.logins) {
      await this.store.save(login);
      imported++;
    }
    this.logger.info('browser', `Imported ${String(imported)} passwords; skipped ${String(file.skipped)} rows.`);
    return { isCancelled: false, imported, skipped: file.skipped };
  }
}
