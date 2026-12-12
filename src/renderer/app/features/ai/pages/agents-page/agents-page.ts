import { ChangeDetectionStrategy, Component, type OnInit, signal, type WritableSignal } from '@angular/core';
import { Card } from '@pebble/components/card/card';
import type { SelectOption } from '@pebble/components/select/select-option';
import { Select } from '@pebble/components/select/select';
import { Switch } from '@pebble/components/switch/switch';
import type { AgentSummary } from '@shared/ai/agent-summary';
import type { AiConnection } from '@shared/ai/ai-connection';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { AiShell } from '../../components/ai-shell/ai-shell';

/**
 * One agent per part: switch each on or off, and pick its connection and model, and for agents that
 * wake by themselves, a model for that background work (usually a cheaper one). An agent that is off
 * never runs, not even when something happens in its part.
 */
@Component({
  selector: 'app-agents-page',
  imports: [AiShell, Card, Select, Switch],
  templateUrl: './agents-page.html',
  styleUrl: './agents-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AgentsPage implements OnInit {
  protected readonly agents: WritableSignal<ReadonlyArray<AgentSummary>> = signal<ReadonlyArray<AgentSummary>>([]);
  protected readonly connections: WritableSignal<ReadonlyArray<AiConnection>> = signal<ReadonlyArray<AiConnection>>([]);

  public constructor(private readonly bridge: OrbitBridge) {}

  public ngOnInit(): void {
    void this.reload();
  }

  protected connectionOptions(): ReadonlyArray<SelectOption> {
    return [
      { value: '', label: 'No connection' },
      ...this.connections().map((connection: AiConnection): SelectOption => ({
        value: connection.id,
        label: connection.label,
      })),
    ];
  }

  protected modelOptions(agent: AgentSummary): ReadonlyArray<SelectOption> {
    const connection: AiConnection | undefined = this.connectionOf(agent);
    if (connection === undefined) {
      return [{ value: '', label: 'Choose a connection first' }];
    }
    return [
      { value: '', label: `The connection’s default (${connection.defaultModel || 'none'})` },
      ...connection.models.map((model: string): SelectOption => ({ value: model, label: model })),
    ];
  }

  protected backgroundModelOptions(agent: AgentSummary): ReadonlyArray<SelectOption> {
    const connection: AiConnection | undefined = this.connectionOf(agent);
    if (connection === undefined) {
      return [{ value: '', label: 'Choose a connection first' }];
    }
    return [
      { value: '', label: 'The same model' },
      ...connection.models.map((model: string): SelectOption => ({ value: model, label: model })),
    ];
  }

  protected async toggle(agent: AgentSummary, enabled: boolean): Promise<void> {
    await this.save({ ...agent, enabled });
  }

  protected async chooseConnection(agent: AgentSummary, value: string): Promise<void> {
    const connection: AiConnection | undefined = this.connections().find(
      (each: AiConnection): boolean => each.id === value,
    );
    await this.save({ ...agent, connectionId: connection?.id, model: undefined, backgroundModel: undefined });
  }

  protected async chooseModel(agent: AgentSummary, value: string): Promise<void> {
    await this.save({ ...agent, model: value === '' ? undefined : value });
  }

  protected async chooseBackgroundModel(agent: AgentSummary, value: string): Promise<void> {
    await this.save({ ...agent, backgroundModel: value === '' ? undefined : value });
  }

  private connectionOf(agent: AgentSummary): AiConnection | undefined {
    return this.connections().find((connection: AiConnection): boolean => connection.id === agent.connectionId);
  }

  private async save(agent: AgentSummary): Promise<void> {
    const saved: AgentSummary = await this.bridge.ai.updateAgent({
      part: agent.part,
      enabled: agent.enabled,
      connectionId: agent.connectionId,
      model: agent.model,
      backgroundModel: agent.backgroundModel,
    });
    this.agents.update((agents: ReadonlyArray<AgentSummary>): ReadonlyArray<AgentSummary> =>
      agents.map((each: AgentSummary): AgentSummary => (each.part === saved.part ? saved : each)),
    );
  }

  private async reload(): Promise<void> {
    const [agents, connections] = await Promise.all([this.bridge.ai.listAgents(), this.bridge.ai.listConnections()]);
    this.agents.set(agents);
    this.connections.set(connections);
  }
}
