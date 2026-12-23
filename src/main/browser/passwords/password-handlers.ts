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

import type { IpcInvocation } from '../../ipc/ipc-invocation';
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
    /** The saved sign-ins of the profile of the window that asks (by its page's id). */
    private readonly storeOf: (senderId: number) => LoginStore,
    private readonly userCheck: UserCheck,
    private readonly files: FileChooser,
    private readonly logger: AppLogger,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(
      listSavedLoginsContract,
      async (_request: undefined, sender: IpcInvocation): Promise<ReadonlyArray<SavedLogin>> =>
        this.storeOf(sender.senderId).list(),
    );
    registry.handle(
      revealSavedLoginContract,
      async (request: SavedLoginRequest, sender: IpcInvocation): Promise<PasswordReveal> =>
        this.reveal(this.storeOf(sender.senderId), request.id),
    );
    registry.handle(
      changeSavedLoginContract,
      async (change: SavedLoginChange, sender: IpcInvocation): Promise<ReadonlyArray<SavedLogin>> => {
        const store: LoginStore = this.storeOf(sender.senderId);
        await store.change(change.id, change.username, change.password);
        return store.list();
      },
    );
    registry.handle(
      removeSavedLoginContract,
      async (request: SavedLoginRequest, sender: IpcInvocation): Promise<ReadonlyArray<SavedLogin>> => {
        const store: LoginStore = this.storeOf(sender.senderId);
        await store.remove(request.id);
        return store.list();
      },
    );
    registry.handle(
      importPasswordsContract,
      async (_request: undefined, sender: IpcInvocation): Promise<PasswordImportResult> =>
        this.import(this.storeOf(sender.senderId)),
    );
  }

  private async reveal(store: LoginStore, id: string): Promise<PasswordReveal> {
    if (!this.userCheck.isAvailable()) {
      return { refusal: 'Orbit shows saved passwords only after Touch ID, which isn’t set up on this computer.' };
    }
    const login: SavedLogin | undefined = await store.find(id);
    if (login === undefined) {
      return { refusal: 'That sign-in isn’t saved any more.' };
    }
    if (!(await this.userCheck.confirm(`show the saved password for ${new URL(login.origin).host}`))) {
      return { refusal: 'Not shown: Touch ID didn’t confirm it was you.' };
    }
    const password: string | undefined = await store.password(id);
    return password === undefined ? { refusal: 'Orbit couldn’t read that password.' } : { password };
  }

  private async import(store: LoginStore): Promise<PasswordImportResult> {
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
      await store.save(login);
      imported++;
    }
    this.logger.info('browser', `Imported ${String(imported)} passwords; skipped ${String(file.skipped)} rows.`);
    return { isCancelled: false, imported, skipped: file.skipped };
  }
}
