import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
} from '@angular/core';
import { Badge } from '@pebble/components/badge/badge';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Card } from '@pebble/components/card/card';
import type { Suggestion } from '@shared/ai/suggestion';
import { SuggestionStatus } from '@shared/ai/suggestion-status';

import { partLabels } from '../../../../shared/parts/part-labels';

/**
 * One suggestion: what an agent noticed, the action it proposes with its exact input, and Accept
 * or Dismiss. Accepting runs the action through the approval gate.
 */
@Component({
  selector: 'app-suggestion-card',
  imports: [Badge, Button, Card],
  templateUrl: './suggestion-card.html',
  styleUrl: './suggestion-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SuggestionCard {
  public readonly suggestion: InputSignal<Suggestion> = input.required<Suggestion>();
  public readonly accepted: OutputEmitterRef<void> = output();
  public readonly dismissed: OutputEmitterRef<void> = output();

  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly isOpen: Signal<boolean> = computed<boolean>(
    (): boolean => this.suggestion().status === SuggestionStatus.Open,
  );
  protected readonly agentLabel: Signal<string> = computed<string>(
    (): string => partLabels.get(this.suggestion().agent) ?? this.suggestion().agent,
  );
}
