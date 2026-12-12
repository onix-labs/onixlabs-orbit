import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type OnInit,
  PendingTasks,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Card } from '@pebble/components/card/card';
import { acceleratorOfKeyPress, describeAccelerator, isUsableAccelerator } from '@shared/menus/accelerator';
import { defaultQuickAddShortcut } from '@shared/todos/default-quick-add-shortcut';
import type { QuickAddShortcutState } from '@shared/todos/quick-add-shortcut-state';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

/**
 * Settings › To-dos: the shortcut that opens the small quick-add window over any app. Press Change
 * and then the keys; it must hold ⌘, ⌃ or ⌥ (Ctrl or Alt elsewhere). It can be turned off, or put
 * back to ⌃⌥Space, and says when another app already has it.
 */
@Component({
  selector: 'app-quick-add-shortcut-settings',
  imports: [Button, Card],
  templateUrl: './quick-add-shortcut-settings.html',
  styleUrl: './quick-add-shortcut-settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown)': 'onKeyDown($event)',
  },
})
export class QuickAddShortcutSettings implements OnInit {
  protected readonly state: WritableSignal<QuickAddShortcutState | undefined> = signal<
    QuickAddShortcutState | undefined
  >(undefined);
  protected readonly isRecording: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly problem: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly defaultShortcut: string = defaultQuickAddShortcut;
  protected readonly keys: Signal<string> = computed<string>((): string => {
    const shortcut: string = this.state()?.shortcut ?? '';
    return shortcut === '' ? 'Off' : describeAccelerator(shortcut, this.platform());
  });
  private readonly platform: WritableSignal<string> = signal<string>('darwin');

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly pendingTasks: PendingTasks,
  ) {}

  public ngOnInit(): void {
    this.pendingTasks.run(async (): Promise<void> => {
      const [state, info] = await Promise.all([this.bridge.todos.getQuickAddShortcut(), this.bridge.app.getInfo()]);
      this.platform.set(info.platform);
      this.state.set(state);
    });
  }

  protected record(): void {
    this.problem.set(undefined);
    this.isRecording.set(true);
  }

  protected async turnOff(): Promise<void> {
    await this.change('');
  }

  protected async restore(): Promise<void> {
    await this.change(defaultQuickAddShortcut);
  }

  /** The keys pressed after Change; Esc stops waiting. */
  protected onKeyDown(event: KeyboardEvent): void {
    if (!this.isRecording()) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Escape') {
      this.isRecording.set(false);
      return;
    }
    const accelerator: string | undefined = acceleratorOfKeyPress(event, this.platform());
    if (accelerator === undefined) {
      return;
    }
    this.isRecording.set(false);
    if (!isUsableAccelerator(accelerator, this.platform())) {
      this.problem.set('Use ⌘, ⌃ or ⌥ with the key, so typing in other apps is never taken over.');
      return;
    }
    void this.change(accelerator);
  }

  private async change(shortcut: string): Promise<void> {
    this.problem.set(undefined);
    this.state.set(await this.bridge.todos.setQuickAddShortcut({ shortcut }));
  }
}
