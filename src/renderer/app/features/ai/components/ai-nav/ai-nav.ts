import { ChangeDetectionStrategy, Component, computed, type Signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NavItem } from '@pebble/components/nav-item/nav-item';
import type { BackgroundBudgetStatus } from '@shared/ai/background-budget-status';

import { AppPath } from '../../../../app-path';
import { AiPath } from '../../ai-path';
import { AssistantState } from '../../services/assistant-state';
import { describeBackgroundSpend } from '../../services/describe-background-spend';
import type { AiNavLink } from './ai-nav-link';
import { aiNavLinks } from './ai-nav-links';

/**
 * The assistant's navigation: chat, suggestions and the settings pages. Shows how many suggestions
 * and approvals are waiting, and beneath them what agents have spent by themselves today, or that
 * they are paused because the background budget is used up.
 */
@Component({
  selector: 'app-ai-nav',
  imports: [NavItem, RouterLink, RouterLinkActive],
  templateUrl: './ai-nav.html',
  styleUrl: './ai-nav.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AiNav {
  protected readonly links: ReadonlyArray<AiNavLink> = aiNavLinks;
  protected readonly usageCommands: ReadonlyArray<string> = ['/', AppPath.Assistant, AiPath.Usage];
  protected readonly isPaused: Signal<boolean> = computed<boolean>(
    (): boolean => this.state.budget()?.isPaused ?? false,
  );
  protected readonly spend: Signal<string> = computed<string>((): string => {
    const status: BackgroundBudgetStatus | undefined = this.state.budget();
    return status === undefined ? '' : describeBackgroundSpend(status);
  });

  public constructor(private readonly state: AssistantState) {
    void state.start();
  }

  protected commands(link: AiNavLink): ReadonlyArray<string> {
    return link.path === AiPath.Chat ? ['/', AppPath.Assistant] : ['/', AppPath.Assistant, link.path];
  }

  protected countFor(link: AiNavLink): number | undefined {
    const count: number =
      link.path === AiPath.Suggestions
        ? this.state.suggestions().length
        : link.path === AiPath.Chat
          ? this.state.approvals().length
          : 0;
    return count === 0 ? undefined : count;
  }
}
