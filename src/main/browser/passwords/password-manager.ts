import type { SavedLogin } from '@shared/browser/saved-login';
import type { SignInFieldBox, SignInSubmission } from '@shared/browser/sign-in-form-messages';

import type { AppLogger } from '../../logging/app-logger';
import type { UserActivations } from '../app-links/user-activations';
import { loginOriginOf } from './login-origin';
import type { LoginPages } from './login-pages';
import type { LoginStore } from './login-store';
import { type PasswordPrompter, SaveLoginChoice } from './password-prompter';

/** How long after a sign-in is sent Orbit may still offer to save it. */
const offerMs: number = 60_000;

/** Where a page's message came from, as Electron (not the page) says. */
export interface LoginMessageSource {
  readonly senderId: number;
  readonly frameUrl: string | undefined;
  readonly isTopFrame: boolean;
}

interface PendingLogin {
  readonly origin: string;
  readonly username: string;
  readonly password: string;
  readonly at: number;
}

/**
 * Saves and fills sites' sign-ins. Every page is treated as hostile:
 * - Only a page's top document counts, and only its own origin: a frame from another site never
 *   sees or saves a sign-in, and a sign-in is offered only on the exact origin it was saved on.
 * - What a page sends is never trusted to name its site; Electron's address for it is.
 * - Saving is offered only for a form the user sent with a real press, once the page moves on.
 * - Nothing is filled until the user picks a sign-in by the field; the page can't ask for one.
 * - Private windows fill saved sign-ins but never save new ones.
 */
export class PasswordManager {
  private readonly pending: Map<number, PendingLogin> = new Map<number, PendingLogin>();

  public constructor(
    private readonly store: LoginStore,
    private readonly prompter: PasswordPrompter,
    private readonly pages: LoginPages,
    private readonly activations: UserActivations,
    private readonly logger: AppLogger,
    private readonly now: () => number = Date.now,
  ) {}

  /** The page's preload saw the user send a sign-in form. */
  public submitted(source: LoginMessageSource, submission: SignInSubmission): void {
    const origin: string | undefined = this.originOf(source);
    if (origin === undefined || this.pages.isPrivate(source.senderId) || !this.activations.wasRecent(source.senderId)) {
      return;
    }
    this.pending.set(source.senderId, { origin, ...submission, at: this.now() });
    this.pages.afterNextNavigation(source.senderId, (): void => {
      void this.offerSave(source.senderId);
    });
  }

  /** The sign-in form the user sent went away without a new page loading. */
  public settled(source: LoginMessageSource): void {
    if (this.originOf(source) !== undefined) {
      void this.offerSave(source.senderId);
    }
  }

  /** The user moved into a sign-in field: offers the site's saved sign-ins by it. */
  public async focused(source: LoginMessageSource, box: SignInFieldBox): Promise<void> {
    const origin: string | undefined = this.originOf(source);
    if (origin === undefined) {
      return;
    }
    const logins: ReadonlyArray<SavedLogin> = await this.store.forOrigin(origin);
    if (logins.length === 0) {
      return;
    }
    const id: string | undefined = await this.prompter.chooseLogin(source.senderId, box, logins);
    const login: SavedLogin | undefined = logins.find((each: SavedLogin): boolean => each.id === id);
    // The page may have gone elsewhere while the user chose.
    const now: string | undefined = this.pages.currentUrl(source.senderId);
    if (login === undefined || now === undefined || loginOriginOf(now) !== login.origin) {
      return;
    }
    const password: string | undefined = box.hasPassword ? await this.store.password(login.id) : undefined;
    if (box.hasPassword && password === undefined) {
      this.logger.warn('browser', 'Could not read a saved password.');
      return;
    }
    this.pages.fill(source.senderId, { username: login.username, password });
    await this.store.markUsed(login.id);
  }

  // The page's own origin, from Electron's address for it, when the message came from its top
  // document showing that same origin.
  private originOf(source: LoginMessageSource): string | undefined {
    const page: string | undefined = this.pages.currentUrl(source.senderId);
    const origin: string | undefined = page === undefined ? undefined : loginOriginOf(page);
    const frame: string | undefined = source.frameUrl === undefined ? undefined : loginOriginOf(source.frameUrl);
    return source.isTopFrame && origin !== undefined && origin === frame ? origin : undefined;
  }

  private async offerSave(contentsId: number): Promise<void> {
    const login: PendingLogin | undefined = this.pending.get(contentsId);
    this.pending.delete(contentsId);
    if (login === undefined || this.now() - login.at > offerMs || (await this.store.isNeverSaved(login.origin))) {
      return;
    }
    const existing: SavedLogin | undefined = (await this.store.forOrigin(login.origin)).find(
      (each: SavedLogin): boolean => each.username === login.username,
    );
    if (existing !== undefined && (await this.store.password(existing.id)) === login.password) {
      return;
    }
    const choice: SaveLoginChoice | undefined = await this.prompter.askSave(contentsId, {
      origin: login.origin,
      username: login.username,
      isUpdate: existing !== undefined,
    });
    try {
      if (choice === SaveLoginChoice.Save) {
        await this.store.save(login);
      } else if (choice === SaveLoginChoice.Never) {
        await this.store.neverSave(login.origin);
      }
    } catch (error: unknown) {
      this.logger.warn('browser', 'Could not save a sign-in.', error);
    }
  }
}
