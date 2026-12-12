import { ChangeDetectionStrategy, Component, computed, input, type InputSignal, type Signal } from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AttachedItem } from '@shared/ai/attached-item';

import { AssistantPanelRequests } from '../../parts/assistant-panel-requests';
import { partLabels } from '../../parts/part-labels';

/**
 * A small "Ask" button each part puts in its own page header, opening the assistant's side panel
 * beside the part, on that part's agent, with what the user has open (the email, the page, the
 * note) attached to the question. It lives in the shell's shared screens, not the assistant's
 * feature, so parts never import each other:
 *
 * ```html
 * <app-assistant-launcher part="mail" [attach]="openEmail()" />
 * ```
 */
@Component({
  selector: 'app-assistant-launcher',
  imports: [Button, Icon],
  templateUrl: './assistant-launcher.html',
  styleUrl: './assistant-launcher.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssistantLauncher {
  public readonly part: InputSignal<OrbitPartName> = input.required<OrbitPartName>();
  /** What the user has open, to attach to the question; `undefined` when nothing is. */
  public readonly attach: InputSignal<AttachedItem | undefined> = input<AttachedItem | undefined>(undefined);

  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly label: Signal<string> = computed<string>((): string => partLabels.get(this.part()) ?? this.part());
  protected readonly hint: Signal<string> = computed<string>((): string => {
    const item: AttachedItem | undefined = this.attach();
    return item === undefined
      ? `Ask the ${this.label()} agent`
      : `Ask the ${this.label()} agent about “${item.title || 'this'}”`;
  });

  public constructor(private readonly requests: AssistantPanelRequests) {}

  protected ask(): void {
    this.requests.ask(this.part(), this.attach());
  }
}
