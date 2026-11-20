import { type ComponentType } from '@angular/cdk/overlay';
import { Dialog, DialogConfig, type DialogRef } from '@angular/cdk/dialog';
import { Injectable } from '@angular/core';

import type { PebbleDialogOptions } from './pebble-dialog-options';

/**
 * Opens dialogs inside the current Orbit window, over a dimmed backdrop. Wraps the CDK dialog, which
 * traps focus in the dialog, closes it on Escape or a backdrop click, and returns focus to where it
 * was. The component should render a `<pebble-dialog>` shell; it can inject `DialogRef` to close
 * itself with a result and `DIALOG_DATA` to read `options.data`:
 *
 * ```ts
 * const ref = this.dialogs.open<Account, AccountData>(AccountDialog, { data, label: 'Add account' });
 * const account = await firstValueFrom(ref.closed);
 * ```
 */
@Injectable({ providedIn: 'root' })
export class PebbleDialog {
  public constructor(private readonly dialog: Dialog) {}

  /**
   * Opens a dialog.
   * @param component The dialog's component.
   * @param options How to open it.
   * @returns Returns the dialog's reference, whose `closed` emits its result.
   */
  public open<TResult = unknown, TData = unknown, TComponent = unknown>(
    component: ComponentType<TComponent>,
    options: PebbleDialogOptions<TData> = {},
  ): DialogRef<TResult, TComponent> {
    const config: DialogConfig<TData, DialogRef<TResult, TComponent>> = new DialogConfig<
      TData,
      DialogRef<TResult, TComponent>
    >();
    config.data = options.data ?? null;
    config.ariaLabel = options.label ?? null;
    config.ariaModal = true;
    config.width = options.width ?? '32rem';
    config.maxWidth = 'calc(100vw - 2rem)';
    config.maxHeight = 'calc(100vh - 2rem)';
    config.disableClose = options.disableClose ?? false;
    config.panelClass = 'pebble-dialog-pane';
    config.backdropClass = 'pebble-overlay-backdrop';
    config.autoFocus = 'first-tabbable';
    config.restoreFocus = true;
    return this.dialog.open<TResult, TData, TComponent>(component, config);
  }

  /** Closes every open dialog. */
  public closeAll(): void {
    this.dialog.closeAll();
  }
}
