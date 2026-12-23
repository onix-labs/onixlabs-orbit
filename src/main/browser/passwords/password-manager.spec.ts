import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import type { SavedLogin } from '@shared/browser/saved-login';
import type { SignInFieldBox, SignInFill } from '@shared/browser/sign-in-form-messages';
import { beforeEach, describe, expect, it } from 'vitest';

import { SecretStore } from '../../secrets/secret-store';
import { InProcessDatabase } from '../../storage/in-process-database';
import { orbitMigrations } from '../../storage/migrations/orbit-migrations';
import { Migrator } from '../../storage/migrator';
import { MaskingEncryption } from '../../testing/masking-encryption';
import { createSilentLogger } from '../../testing/create-silent-logger';
import { UserActivations } from '../app-links/user-activations';
import { browserMigrations } from '../storage/browser-migrations';
import { LoginPages } from './login-pages';
import { LoginSaveOutcome, LoginStore } from './login-store';
import { type LoginMessageSource, PasswordManager } from './password-manager';
import { PasswordPrompter, SaveLoginChoice, type SaveLoginQuestion } from './password-prompter';

class ScriptedPrompter extends PasswordPrompter {
  public saveAnswer: SaveLoginChoice | undefined = SaveLoginChoice.Save;
  public chooseAnswer: (logins: ReadonlyArray<SavedLogin>) => string | undefined = (
    logins: ReadonlyArray<SavedLogin>,
  ): string | undefined => logins[0]?.id;
  public readonly asked: Array<SaveLoginQuestion> = [];
  public readonly offered: Array<ReadonlyArray<string>> = [];
  public onChoose: () => void = (): void => undefined;

  public async askSave(_contentsId: number, question: SaveLoginQuestion): Promise<SaveLoginChoice | undefined> {
    this.asked.push(question);
    return Promise.resolve(this.saveAnswer);
  }

  public async chooseLogin(
    _contentsId: number,
    _box: SignInFieldBox,
    logins: ReadonlyArray<SavedLogin>,
  ): Promise<string | undefined> {
    this.offered.push(logins.map((login: SavedLogin): string => login.username));
    this.onChoose();
    return Promise.resolve(this.chooseAnswer(logins));
  }
}

class FakePages extends LoginPages {
  public url: string = 'https://shop.example/login';
  public isPrivateWindow: boolean = false;
  public readonly fills: Array<SignInFill> = [];
  private navigation: (() => void) | undefined = undefined;

  public currentUrl(): string | undefined {
    return this.url;
  }

  public isPrivate(): boolean {
    return this.isPrivateWindow;
  }

  public afterNextNavigation(_contentsId: number, callback: () => void): void {
    this.navigation = callback;
  }

  public fill(_contentsId: number, fill: SignInFill): void {
    this.fills.push(fill);
  }

  public navigate(url: string): void {
    this.url = url;
    const callback: (() => void) | undefined = this.navigation;
    this.navigation = undefined;
    callback?.();
  }
}

const box: SignInFieldBox = { x: 10, y: 20, width: 200, height: 30, hasPassword: true };

function top(frameUrl: string = 'https://shop.example/login'): LoginMessageSource {
  return { senderId: 7, frameUrl, isTopFrame: true };
}

async function settle(): Promise<void> {
  for (let index: number = 0; index < 10; index++) {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
  }
}

describe('PasswordManager', (): void => {
  let store: LoginStore;
  let prompter: ScriptedPrompter;
  let pages: FakePages;
  let activations: UserActivations;
  let passwords: PasswordManager;

  beforeEach(async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    await new Migrator(database, [...orbitMigrations, ...browserMigrations]).migrate();
    store = new LoginStore(database, defaultProfileId, new SecretStore(database, new MaskingEncryption()));
    prompter = new ScriptedPrompter();
    pages = new FakePages();
    activations = new UserActivations();
    activations.record(7);
    passwords = new PasswordManager(store, prompter, pages, activations, createSilentLogger());
  });

  async function signIn(username: string, password: string, source: LoginMessageSource = top()): Promise<void> {
    passwords.submitted(source, { username, password });
    pages.navigate('https://shop.example/account');
    await settle();
  }

  it('offers to save a sign-in once the page moves on, and keeps it encrypted', async (): Promise<void> => {
    await signIn('ada', 'secret');
    expect(prompter.asked).toEqual([{ origin: 'https://shop.example', username: 'ada', isUpdate: false }]);
    const [saved] = await store.list();
    expect(saved).toMatchObject({ origin: 'https://shop.example', username: 'ada' });
    expect(await store.password(saved?.id ?? '')).toBe('secret');
  });

  it('offers to update a changed password, and asks nothing when it is the same', async (): Promise<void> => {
    await store.save({ origin: 'https://shop.example', username: 'ada', password: 'old' });
    await signIn('ada', 'old');
    expect(prompter.asked).toEqual([]);
    activations.record(7);
    pages.url = 'https://shop.example/login';
    await signIn('ada', 'new');
    expect(prompter.asked).toEqual([{ origin: 'https://shop.example', username: 'ada', isUpdate: true }]);
  });

  it('never offers again on a site the user said never to', async (): Promise<void> => {
    prompter.saveAnswer = SaveLoginChoice.Never;
    await signIn('ada', 'secret');
    activations.record(7);
    pages.url = 'https://shop.example/login';
    await signIn('bob', 'other');
    expect(prompter.asked).toHaveLength(1);
    expect(await store.list()).toEqual([]);
  });

  it('never saves in a private window, from a frame, without a real press, or for another site', async (): Promise<void> => {
    pages.isPrivateWindow = true;
    await signIn('ada', 'secret');
    pages.isPrivateWindow = false;
    pages.url = 'https://shop.example/login';
    await signIn('ada', 'secret', { senderId: 7, frameUrl: 'https://shop.example/login', isTopFrame: false });
    pages.url = 'https://shop.example/login';
    // A frame from another site, or a page claiming to be elsewhere.
    await signIn('ada', 'secret', top('https://tracker.example/frame'));
    pages.url = 'https://shop.example/login';
    passwords = new PasswordManager(store, prompter, pages, new UserActivations(), createSilentLogger());
    await signIn('ada', 'secret');
    expect(prompter.asked).toEqual([]);
  });

  it('fills a saved sign-in only after the user picks it, on its exact origin only', async (): Promise<void> => {
    await store.save({ origin: 'https://shop.example', username: 'ada', password: 'secret' });
    await passwords.focused(top(), box);
    expect(prompter.offered).toEqual([['ada']]);
    expect(pages.fills).toEqual([{ username: 'ada', password: 'secret' }]);

    // Look-alikes and the plain site get nothing offered.
    for (const url of ['https://examp1e-shop.example/', 'http://shop.example/', 'https://www.shop.example/']) {
      pages.url = url;
      await passwords.focused(top(url), box);
    }
    expect(prompter.offered).toHaveLength(1);
  });

  it('fills nothing when the user picks none, or the page went elsewhere meanwhile', async (): Promise<void> => {
    await store.save({ origin: 'https://shop.example', username: 'ada', password: 'secret' });
    prompter.chooseAnswer = (): undefined => undefined;
    await passwords.focused(top(), box);
    prompter.chooseAnswer = (logins: ReadonlyArray<SavedLogin>): string | undefined => logins[0]?.id;
    prompter.onChoose = (): void => {
      pages.url = 'https://evil.example/';
    };
    await passwords.focused(top(), box);
    expect(pages.fills).toEqual([]);
  });

  it('fills only the username on a username-only step, and fills in private windows', async (): Promise<void> => {
    await store.save({ origin: 'https://shop.example', username: 'ada', password: 'secret' });
    pages.isPrivateWindow = true;
    await passwords.focused(top(), { ...box, hasPassword: false });
    expect(pages.fills).toEqual([{ username: 'ada', password: undefined }]);
  });

  it('offers nothing in a frame', async (): Promise<void> => {
    await store.save({ origin: 'https://shop.example', username: 'ada', password: 'secret' });
    await passwords.focused({ senderId: 7, frameUrl: 'https://shop.example/login', isTopFrame: false }, box);
    expect(prompter.offered).toEqual([]);
  });
});

describe('LoginStore', (): void => {
  it('saves, updates, changes and removes sign-ins, with their passwords as secrets', async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    await new Migrator(database, [...orbitMigrations, ...browserMigrations]).migrate();
    const store: LoginStore = new LoginStore(
      database,
      defaultProfileId,
      new SecretStore(database, new MaskingEncryption()),
    );
    expect(await store.save({ origin: 'https://a.example', username: 'ada', password: 'one' })).toBe(
      LoginSaveOutcome.Saved,
    );
    expect(await store.save({ origin: 'https://a.example', username: 'ada', password: 'one' })).toBe(
      LoginSaveOutcome.Unchanged,
    );
    expect(await store.save({ origin: 'https://a.example', username: 'ada', password: 'two' })).toBe(
      LoginSaveOutcome.Updated,
    );
    const [login] = await store.list();
    const id: string = login?.id ?? '';
    // The database holds no password in the clear.
    const rows: ReadonlyArray<Record<string, unknown>> = await database.query('SELECT * FROM browser_logins', []);
    expect(JSON.stringify(rows)).not.toContain('two');
    await store.change(id, 'ada.l', undefined);
    expect(await store.password(id)).toBe('two');
    expect((await store.find(id))?.username).toBe('ada.l');
    await store.remove(id);
    expect(await store.list()).toEqual([]);
    expect(await store.password(id)).toBeUndefined();
  });
});
