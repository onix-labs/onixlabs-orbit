import { ChangeDetectionStrategy, Component, input, type InputSignal } from '@angular/core';
import type { StatusPopupContent } from '@shared/popups/status-popup-content';

/**
 * A one-line pill at the foot of the page, such as the address of the link under the pointer. It
 * is only text: the pointer passes through its window to the page.
 */
@Component({
  selector: 'app-popup-status',
  templateUrl: './popup-status.html',
  styleUrl: './popup-status.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopupStatus {
  public readonly content: InputSignal<StatusPopupContent> = input.required<StatusPopupContent>();
}
