import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type OnDestroy,
  type OnInit,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Card } from '@pebble/components/card/card';
import { Icon } from '@pebble/components/icon/icon';
import type { PasswordImportResult } from '@shared/browser/password-import-result';
import type { PasswordReveal } from '@shared/browser/password-reveal';
import type { SavedLogin } from '@shared/browser/saved-login';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

/** How long a shown password stays on screen. */
const shownMs: number = 30_000;

/** A sign-in being changed: its new username, and a new password if one is typed. */
interface LoginDraft {
  readonly id: string;
  readonly username: string;
  readonly password: string;
}

/**
 * The browser's saved passwords: found by site or username, shown after Touch ID (for half a
 * minute), changed, deleted, and imported from another browser's or password manager's file.
 */
@Component({
  selector: 'app-password-settings',
  imports: [Button, Card, Icon],
  templateUrl: './password-settings.html',
  styleUrl: './password-settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PasswordSettings implements OnInit, OnDestroy {
  protected readonly logins: WritableSignal<ReadonlyArray<SavedLogin>> = signal<ReadonlyArray<SavedLogin>>([]);
  protected readonly filter: WritableSignal<string> = signal<string>('');
  protected readonly shown: WritableSignal<{ readonly id: string; readonly password: string } | undefined> = signal<
    { readonly id: string; readonly password: string } | undefined
  >(undefined);
  protected readonly draft: WritableSignal<LoginDraft | undefined> = signal<LoginDraft | undefined>(undefined);
  protected readonly message: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly shownLogins: Signal<ReadonlyArray<SavedLogin>> = computed<ReadonlyArray<SavedLogin>>(
    (): ReadonlyArray<SavedLogin> => {
      const words: string = this.filter().trim().toLowerCase();
      return this.logins().filter(
        (login: SavedLogin): boolean =>
          words === '' || login.origin.toLowerCase().includes(words) || login.username.toLowerCase().includes(words),
      );
    },
  );
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  private hideTimer: ReturnType<typeof setTimeout> | undefined = undefined;

  public constructor(private readonly bridge: OrbitBridge) {}

  public ngOnInit(): void {
    void this.load();
  }

  public ngOnDestroy(): void {
    clearTimeout(this.hideTimer);
  }

  protected siteOf(login: SavedLogin): string {
    try {
      const url: URL = new URL(login.origin);
      return url.protocol === 'https:' ? url.host : login.origin;
    } catch {
      return login.origin;
    }
  }

  protected onFilter(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.filter.set(event.target.value);
    }
  }

  protected async show(login: SavedLogin): Promise<void> {
    const reveal: PasswordReveal = await this.bridge.browser.revealSavedLogin({ id: login.id });
    if (reveal.password === undefined) {
      this.message.set(reveal.refusal ?? 'Orbit couldn’t show that password.');
      return;
    }
    this.message.set(undefined);
    this.shown.set({ id: login.id, password: reveal.password });
    clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout((): void => {
      this.shown.set(undefined);
    }, shownMs);
  }

  protected hide(): void {
    this.shown.set(undefined);
  }

  protected edit(login: SavedLogin): void {
    this.draft.set({ id: login.id, username: login.username, password: '' });
  }

  protected onDraftUsername(event: Event): void {
    const draft: LoginDraft | undefined = this.draft();
    if (draft !== undefined && event.target instanceof HTMLInputElement) {
      this.draft.set({ ...draft, username: event.target.value });
    }
  }

  protected onDraftPassword(event: Event): void {
    const draft: LoginDraft | undefined = this.draft();
    if (draft !== undefined && event.target instanceof HTMLInputElement) {
      this.draft.set({ ...draft, password: event.target.value });
    }
  }

  protected async saveDraft(): Promise<void> {
    const draft: LoginDraft | undefined = this.draft();
    if (draft === undefined) {
      return;
    }
    this.logins.set(
      await this.bridge.browser.changeSavedLogin({
        id: draft.id,
        username: draft.username,
        password: draft.password === '' ? undefined : draft.password,
      }),
    );
    this.draft.set(undefined);
    this.shown.set(undefined);
  }

  protected cancelDraft(): void {
    this.draft.set(undefined);
  }

  protected async remove(login: SavedLogin): Promise<void> {
    this.logins.set(await this.bridge.browser.removeSavedLogin({ id: login.id }));
  }

  protected async import(): Promise<void> {
    try {
      const result: PasswordImportResult = await this.bridge.browser.importPasswords();
      if (!result.isCancelled) {
        this.message.set(
          `Imported ${describe(result.imported)}` +
            (result.skipped === 0 ? '.' : `; skipped ${String(result.skipped)} that weren’t for a web site.`),
        );
        await this.load();
      }
    } catch {
      this.message.set('That file couldn’t be imported. Export the passwords as a CSV file and try again.');
    }
  }

  private async load(): Promise<void> {
    this.logins.set(await this.bridge.browser.listSavedLogins());
  }
}

function describe(count: number): string {
  return count === 1 ? '1 password' : `${String(count)} passwords`;
}
