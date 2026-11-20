import { ChangeDetectionStrategy, Component, computed, input, type InputSignal, type Signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import type { OrbitPartName } from '@shared/actions/orbit-part-name';

import { AppPath } from '../../../app-path';
import { partLabels } from '../../parts/part-labels';

/**
 * A small "Ask" button each part puts in its own page header, opening the assistant on that part's
 * agent. It lives in the shell's shared screens, not the assistant's feature, so parts never import
 * each other:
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
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly label: Signal<string> = computed<string>((): string => partLabels.get(this.part()) ?? this.part());
}
