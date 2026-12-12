import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AgentSummary } from '@shared/ai/agent-summary';
import type { AiConnectionId } from '@shared/ai/ai-connection-id';
import type { UpdateAgentRequest } from '@shared/ai/update-agent-request';

import { AiSetupError } from '../ai-setup-error';
import type { ConnectionService } from '../connections/connection-service';
import type { StoredConnection } from '../connections/stored-connection';
import type { ModelInfo } from '../providers/model-info';
import type { AgentDefinition } from './agent-definition';
import { agentDefinitions } from './agent-definitions';
import { AgentRunMode } from './agent-run-mode';
import type { AgentSettings } from './agent-settings';
import type { AgentSettingsStore } from './agent-settings-store';
import { findAgentDefinition } from './find-agent-definition';
import type { ResolvedAgent } from './resolved-agent';

/**
 * The agents and their settings. An agent runs only when the user has switched it on and it has a
 * working connection; {@link resolve} is the one place that decides.
 */
export class AgentDirectory {
  public constructor(
    private readonly settings: AgentSettingsStore,
    private readonly connections: ConnectionService,
  ) {}

  public async list(): Promise<ReadonlyArray<AgentSummary>> {
    return Promise.all(
      agentDefinitions.map(async (definition: AgentDefinition): Promise<AgentSummary> =>
        this.summary(definition, await this.settings.get(definition.part)),
      ),
    );
  }

  public async update(request: UpdateAgentRequest): Promise<AgentSummary> {
    if (request.connectionId !== undefined && (await this.connections.stored(request.connectionId)) === undefined) {
      throw new AiSetupError('That connection no longer exists.');
    }
    const settings: AgentSettings = {
      part: request.part,
      enabled: request.enabled,
      connectionId: request.connectionId,
      model: request.model,
      backgroundModel: request.backgroundModel,
    };
    await this.settings.save(settings);
    return this.summary(findAgentDefinition(request.part), settings);
  }

  public async isEnabled(part: OrbitPartName): Promise<boolean> {
    const settings: AgentSettings = await this.settings.get(part);
    return settings.enabled && settings.connectionId !== undefined;
  }

  /**
   * Gives agents with no connection the first one the user adds, still switched off, so turning
   * them on is a single click.
   * @param connectionId The new connection.
   */
  public async offerConnection(connectionId: AiConnectionId): Promise<void> {
    for (const definition of agentDefinitions) {
      const settings: AgentSettings = await this.settings.get(definition.part);
      if (settings.connectionId === undefined) {
        await this.settings.save({ ...settings, connectionId });
      }
    }
  }

  /**
   * Forgets a removed connection, switching off the agents that used it.
   * @param connectionId The removed connection.
   */
  public async forgetConnection(connectionId: AiConnectionId): Promise<void> {
    for (const definition of agentDefinitions) {
      const settings: AgentSettings = await this.settings.get(definition.part);
      if (settings.connectionId === connectionId) {
        await this.settings.save({
          ...settings,
          enabled: false,
          connectionId: undefined,
          model: undefined,
          backgroundModel: undefined,
        });
      }
    }
  }

  /**
   * The agent, ready to run.
   * @param part The agent's part.
   * @param mode Whether the user asked or the agent woke by itself, which may use a cheaper model.
   * @param chosen The model chosen for the conversation, which wins over the agent's own.
   * @returns Returns the agent with its provider and model. A model the connection no longer offers
   * (since a test found the service's live list) gives way to the connection's default.
   */
  public async resolve(part: OrbitPartName, mode: AgentRunMode, chosen?: string): Promise<ResolvedAgent> {
    const definition: AgentDefinition = findAgentDefinition(part);
    const settings: AgentSettings = await this.settings.get(part);
    if (!settings.enabled) {
      throw new AiSetupError(`Switch the ${definition.name} on in Assistant settings first.`);
    }
    const connection: StoredConnection | undefined =
      settings.connectionId === undefined ? undefined : await this.connections.stored(settings.connectionId);
    if (connection === undefined) {
      throw new AiSetupError(`Choose an AI connection for the ${definition.name} in Assistant settings.`);
    }
    const wanted: string | undefined =
      chosen ?? (mode === AgentRunMode.Wake ? (settings.backgroundModel ?? settings.model) : settings.model);
    const model: string =
      wanted !== undefined && (connection.models.length === 0 || connection.models.includes(wanted))
        ? wanted
        : connection.defaultModel;
    if (model === '') {
      throw new AiSetupError(`Choose a model for the ${definition.name} in Assistant settings.`);
    }
    return {
      definition,
      provider: await this.connections.provider(connection),
      preset: connection.preset,
      model,
      limits: connection.modelLimits.find((limits: ModelInfo): boolean => limits.id === model),
    };
  }

  private summary(definition: AgentDefinition, settings: AgentSettings): AgentSummary {
    return {
      part: definition.part,
      name: definition.name,
      job: definition.job,
      enabled: settings.enabled,
      connectionId: settings.connectionId,
      model: settings.model,
      backgroundModel: settings.backgroundModel,
      wakesByItself: definition.wakeKinds.length > 0,
    };
  }
}
