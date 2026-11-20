import type { DialogRef } from '@angular/cdk/dialog';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { ConfirmDialog } from '../components/confirm-dialog/confirm-dialog';
import type { ConfirmOptions } from './confirm-options';
import { PebbleDialog } from './pebble-dialog';

/**
 * Asks the user to confirm an action in a Pebble dialog:
 *
 * ```ts
 * if (await this.confirm.ask({ heading: 'Delete this note?', message: 'It can't be recovered.',
 *                              confirmLabel: 'Delete', destructive: true })) { ... }
 * ```
 */
@Injectable({ providedIn: 'root' })
export class PebbleConfirm {
  public constructor(private readonly dialogs: PebbleDialog) {}

  /**
   * Opens the question and waits for the answer.
   * @param options What to ask.
   * @returns Returns `true` when the user confirms, and `false` when they cancel or dismiss it.
   */
  public async ask(options: ConfirmOptions): Promise<boolean> {
    const ref: DialogRef<boolean, ConfirmDialog> = this.dialogs.open<boolean, ConfirmOptions, ConfirmDialog>(
      ConfirmDialog,
      { data: options, label: options.heading, width: '26rem' },
    );
    const answer: boolean | undefined = await firstValueFrom(ref.closed);
    return answer === true;
  }
}
