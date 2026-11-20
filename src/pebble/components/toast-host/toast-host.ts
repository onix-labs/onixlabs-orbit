import { ChangeDetectionStrategy, Component, type Signal } from '@angular/core';

import { Intent } from '../../core/intent';
import { intentIcon } from '../../core/intent-icon';
import { PebbleToasts } from '../../services/pebble-toasts';
import type { ToastMessage } from '../../services/toast-message';
import { CloseButton } from '../close-button/close-button';
import { Icon } from '../icon/icon';

/**
 * Where {@link PebbleToasts} appear: a live region in the window's bottom-right corner. Place it once,
 * in the app shell: `<pebble-toast-host />`. Danger toasts are announced at once; the rest politely.
 */
@Component({
  selector: 'pebble-toast-host',
  imports: [CloseButton, Icon],
  templateUrl: './toast-host.html',
  styleUrl: './toast-host.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'region',
    'aria-label': 'Notifications',
  },
})
export class ToastHost {
  protected readonly toasts: Signal<ReadonlyArray<ToastMessage>>;
  protected readonly danger: Intent = Intent.Danger;

  public constructor(private readonly service: PebbleToasts) {
    this.toasts = service.toasts;
  }

  protected iconFor(toast: ToastMessage): string {
    return intentIcon(toast.intent);
  }

  protected dismiss(toast: ToastMessage): void {
    this.service.dismiss(toast.id);
  }

  protected run(toast: ToastMessage): void {
    this.service.runAction(toast);
  }
}
