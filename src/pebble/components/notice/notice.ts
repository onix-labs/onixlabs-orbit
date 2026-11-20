import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  type InputSignalWithTransform,
  output,
  type OutputEmitterRef,
  type Signal,
} from '@angular/core';

import { Intent } from '../../core/intent';
import { intentIcon } from '../../core/intent-icon';
import { CloseButton } from '../close-button/close-button';
import { Icon } from '../icon/icon';

/**
 * A tinted panel that explains something in place (a restart is needed, sign-in failed). Warnings
 * and dangers are announced at once (`role="alert"`), the rest politely (`role="status"`). Projected
 * content is the body; content marked `pebbleNoticeActions` sits under it:
 *
 * ```html
 * <pebble-notice [intent]="warning" heading="Offline" dismissible (dismissed)="hide()">
 *   Mail will send when you're back online.
 * </pebble-notice>
 * ```
 */
@Component({
  selector: 'pebble-notice',
  imports: [CloseButton, Icon],
  templateUrl: './notice.html',
  styleUrl: './notice.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.role]': 'role()',
    '[attr.data-intent]': 'intent()',
  },
})
export class Notice {
  public readonly intent: InputSignal<Intent> = input<Intent>(Intent.Info);
  public readonly heading: InputSignal<string | undefined> = input<string | undefined>(undefined);
  /** A Tabler icon in place of the intent's own; `''` for none. */
  public readonly icon: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly dismissible: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly dismissLabel: InputSignal<string> = input<string>('Dismiss');
  public readonly dismissed: OutputEmitterRef<void> = output();

  protected readonly glyph: Signal<string> = computed<string>((): string => this.icon() ?? intentIcon(this.intent()));
  protected readonly role: Signal<string> = computed<string>((): string =>
    this.intent() === Intent.Warning || this.intent() === Intent.Danger ? 'alert' : 'status',
  );

  protected dismiss(): void {
    this.dismissed.emit();
  }
}
