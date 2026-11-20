import { ChangeDetectionStrategy, Component, computed, type Signal, signal, type WritableSignal } from '@angular/core';
import { Card } from '@pebble/components/card/card';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import { Switch } from '@pebble/components/switch/switch';
import type { Suggestion } from '@shared/ai/suggestion';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { AiShell } from '../../components/ai-shell/ai-shell';
import { SuggestionCard } from '../../components/suggestion-card/suggestion-card';
import { AssistantState } from '../../services/assistant-state';

/**
 * What the agents noticed and propose. Each thing gets one suggestion, however many parts saw it,
 * and a dismissed one does not come back.
 */
@Component({
  selector: 'app-suggestions-page',
  imports: [AiShell, Card, EmptyState, SuggestionCard, Switch],
  templateUrl: './suggestions-page.html',
  styleUrl: './suggestions-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SuggestionsPage {
  protected readonly showClosed: WritableSignal<boolean> = signal<boolean>(false);
  private readonly all: WritableSignal<ReadonlyArray<Suggestion>> = signal<ReadonlyArray<Suggestion>>([]);
  protected readonly suggestions: Signal<ReadonlyArray<Suggestion>>;

  public constructor(
    private readonly state: AssistantState,
    private readonly bridge: OrbitBridge,
  ) {
    void state.start();
    this.suggestions = computed<ReadonlyArray<Suggestion>>((): ReadonlyArray<Suggestion> =>
      this.showClosed() ? this.all() : this.state.suggestions(),
    );
  }

  protected async show(closed: boolean): Promise<void> {
    this.showClosed.set(closed);
    await this.reload();
  }

  protected async accept(suggestion: Suggestion): Promise<void> {
    await this.state.accept(suggestion.id);
    await this.reload();
  }

  protected async dismiss(suggestion: Suggestion): Promise<void> {
    await this.state.dismiss(suggestion.id);
    await this.reload();
  }

  private async reload(): Promise<void> {
    if (this.showClosed()) {
      this.all.set(await this.bridge.ai.listSuggestions({ includeClosed: true }));
    }
  }
}
