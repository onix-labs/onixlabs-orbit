import { DatePipe } from '@angular/common';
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
import { Icon } from '@pebble/components/icon/icon';
import { Intent } from '@pebble/core/intent';
import { ActionEffect } from '@shared/actions/action-effect';
import { alwaysNeedsApproval } from '@shared/actions/always-needs-approval';
import { ApprovalDecision } from '@shared/ai/approval-decision';
import type { ApprovalRequest } from '@shared/ai/approval-request';

import { effectLabels } from '../../services/effect-labels';
import { partLabels } from '../../../../shared/parts/part-labels';

/**
 * One approval request: which agent asks to run what, the exact input, and why the user is asked.
 * Approving for the whole conversation is offered only when the engine allows it.
 */
@Component({
  selector: 'app-approval-card',
  imports: [Badge, Button, DatePipe, Icon],
  templateUrl: './approval-card.html',
  styleUrl: './approval-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApprovalCard {
  public readonly approval: InputSignal<ApprovalRequest> = input.required<ApprovalRequest>();
  public readonly decided: OutputEmitterRef<ApprovalDecision> = output<ApprovalDecision>();

  protected readonly decisions: typeof ApprovalDecision = ApprovalDecision;
  protected readonly variants: typeof ButtonVariant = ButtonVariant;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly agentLabel: Signal<string> = computed<string>(
    (): string => partLabels.get(this.approval().agent) ?? this.approval().agent,
  );
  protected readonly effectLabel: Signal<string> = computed<string>(
    (): string => effectLabels.get(this.approval().effect) ?? this.approval().effect,
  );
  protected readonly effectIntent: Signal<Intent> = computed<Intent>((): Intent => {
    const effect: ActionEffect = this.approval().effect;
    if (alwaysNeedsApproval(effect)) {
      return Intent.Danger;
    }
    return effect === ActionEffect.Read ? Intent.Info : Intent.Primary;
  });
}
