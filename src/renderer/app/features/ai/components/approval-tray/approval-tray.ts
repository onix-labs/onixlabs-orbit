import {
  ChangeDetectionStrategy,
  Component,
  effect,
  type EffectCleanupRegisterFn,
  signal,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { Icon } from '@pebble/components/icon/icon';
import type { ApprovalDecision } from '@shared/ai/approval-decision';
import type { ApprovalRequest } from '@shared/ai/approval-request';

import { OpenOverlays } from '../../../../shared/overlays/open-overlays';
import { AssistantState } from '../../services/assistant-state';
import { ApprovalCard } from '../approval-card/approval-card';

/**
 * The shell's approval tray: a button in the title strip whenever an agent is waiting for the
 * user, wherever they are in Orbit, opening the requests to answer. It opens by itself when a new
 * request arrives. The title strip is never covered by a web page, so the button always shows; the
 * open panel reaches over the page area, so it counts as an open overlay and the page steps aside.
 */
@Component({
  selector: 'app-approval-tray',
  imports: [ApprovalCard, Icon],
  templateUrl: './approval-tray.html',
  styleUrl: './approval-tray.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApprovalTray {
  protected readonly approvals: Signal<ReadonlyArray<ApprovalRequest>>;
  protected readonly isOpen: WritableSignal<boolean> = signal<boolean>(false);
  private seen: ReadonlySet<string> = new Set<string>();

  public constructor(
    private readonly state: AssistantState,
    overlays: OpenOverlays,
  ) {
    this.approvals = state.approvals;
    void state.start();
    effect((): void => {
      const ids: ReadonlySet<string> = new Set<string>(
        this.approvals().map((each: ApprovalRequest): string => each.id),
      );
      if ([...ids].some((id: string): boolean => !this.seen.has(id))) {
        this.isOpen.set(true);
      }
      if (ids.size === 0) {
        this.isOpen.set(false);
      }
      this.seen = ids;
    });
    effect((onCleanup: EffectCleanupRegisterFn): void => {
      if (this.isOpen()) {
        onCleanup(overlays.cover());
      }
    });
  }

  protected toggle(): void {
    this.isOpen.update((open: boolean): boolean => !open);
  }

  protected async answer(approval: ApprovalRequest, decision: ApprovalDecision): Promise<void> {
    await this.state.answer(approval.id, decision);
  }
}
