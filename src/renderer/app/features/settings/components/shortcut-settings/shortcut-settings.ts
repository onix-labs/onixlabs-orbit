import {
  ChangeDetectionStrategy,
  Component,
  computed,
  HostListener,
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
import { acceleratorOfKeyPress, describeAccelerator } from '@shared/menus/accelerator';
import type { ShortcutChangeResult, ShortcutEntry } from '@shared/menus/shortcut-entry';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

/**
 * Settings › Shortcuts: every command in the menus with its keyboard shortcut, found by name or
 * shortcut; pressing Change and then keys sets a new one (a clash is refused, saying with what),
 * and each can have none or its own back. They show in the menus at once and are kept.
 */
@Component({
  selector: 'app-shortcut-settings',
  imports: [Button, Card],
  templateUrl: './shortcut-settings.html',
  styleUrl: './shortcut-settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShortcutSettings implements OnInit, OnDestroy {
  protected readonly shortcuts: WritableSignal<ReadonlyArray<ShortcutEntry>> = signal<ReadonlyArray<ShortcutEntry>>([]);
  protected readonly filter: WritableSignal<string> = signal<string>('');
  /** The command waiting for its new keys. */
  protected readonly recording: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly problem: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly platform: WritableSignal<string> = signal<string>('darwin');
  protected readonly shown: Signal<ReadonlyArray<ShortcutEntry>> = computed<ReadonlyArray<ShortcutEntry>>(
    (): ReadonlyArray<ShortcutEntry> => {
      const words: string = this.filter().trim().toLowerCase();
      return this.shortcuts().filter(
        (entry: ShortcutEntry): boolean =>
          words === '' ||
          entry.label.toLowerCase().includes(words) ||
          entry.menu.toLowerCase().includes(words) ||
          this.describe(entry.accelerator).toLowerCase().includes(words),
      );
    },
  );
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;

  public constructor(private readonly bridge: OrbitBridge) {}

  public ngOnInit(): void {
    void this.load();
  }

  public ngOnDestroy(): void {
    if (this.recording() !== undefined) {
      void this.bridge.browser.pauseShortcuts({ isPaused: false });
    }
  }

  protected describe(accelerator: string | undefined): string {
    return accelerator === undefined ? '' : describeAccelerator(accelerator, this.platform());
  }

  protected onFilter(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.filter.set(event.target.value);
    }
  }

  protected async record(id: string): Promise<void> {
    this.problem.set(undefined);
    this.recording.set(id);
    // The menu's shortcuts would take the keys first; they wait while these are pressed.
    await this.bridge.browser.pauseShortcuts({ isPaused: true });
  }

  private async stopRecording(): Promise<void> {
    this.recording.set(undefined);
    await this.bridge.browser.pauseShortcuts({ isPaused: false });
  }

  /** The keys pressed while a command waits for them; Escape stops waiting. */
  @HostListener('document:keydown', ['$event'])
  public onKeyDown(event: KeyboardEvent): void {
    const id: string | undefined = this.recording();
    if (id === undefined) {
      return;
    }
    void this.take(event, id);
  }

  private async take(event: KeyboardEvent, id: string): Promise<void> {
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Escape') {
      await this.stopRecording();
      return;
    }
    const accelerator: string | undefined = acceleratorOfKeyPress(event, this.platform());
    if (accelerator !== undefined) {
      await this.stopRecording();
      await this.change(id, accelerator);
    }
  }

  protected async clear(id: string): Promise<void> {
    await this.change(id, '');
  }

  protected async restore(id: string): Promise<void> {
    await this.change(id, null);
  }

  protected async resetAll(): Promise<void> {
    this.problem.set(undefined);
    this.shortcuts.set(await this.bridge.browser.resetShortcuts());
  }

  private async change(id: string, accelerator: string | null): Promise<void> {
    const result: ShortcutChangeResult = await this.bridge.browser.changeShortcut({ id, accelerator });
    this.shortcuts.set(result.shortcuts);
    this.problem.set(result.problem);
  }

  private async load(): Promise<void> {
    const [shortcuts, info] = await Promise.all([this.bridge.browser.listShortcuts(), this.bridge.app.getInfo()]);
    this.platform.set(info.platform);
    this.shortcuts.set(shortcuts);
  }
}
