import { ChangeDetectionStrategy, Component, computed, input, type InputSignal, type Signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { Icon } from '@pebble/components/icon/icon';
import type { OrbitPartName } from '@shared/actions/orbit-part-name';

import { AppPath } from '../../../../app-path';
import { partLabels } from '../../services/part-labels';

/**
 * An "Ask" button any part can drop into its own page, opening the assistant on that part's agent:
 *
 * ```html
 * <app-assistant-launcher part="mail" />
 * ```
 */
@Component({
  selector: 'app-assistant-launcher',
  imports: [Button, Icon, RouterLink],
  templateUrl: './assistant-launcher.html',
  styleUrl: './assistant-launcher.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssistantLauncher {
  public readonly part: InputSignal<OrbitPartName> = input.required<OrbitPartName>();

  protected readonly commands: ReadonlyArray<string> = ['/', AppPath.Assistant];
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly label: Signal<string> = computed<string>((): string => partLabels.get(this.part()) ?? this.part());
}
