import { join } from 'node:path';

import { MenuCommand } from '@shared/menus/menu-command';

import type { FeatureContext } from '../app/feature-context';
import { FeatureModule } from '../app/feature-module';
import { ElectronDesktopNotifier } from '../dock/electron-desktop-notifier';
import { AiHandlers } from '../ipc/handlers/ai-handlers';
import { ElectronMenuCommandSender } from '../menus/electron-menu-command-sender';
import type { Migration } from '../storage/migration';
import { ActivityLog } from './activity/activity-log';
import { ElectronFileSaver } from './activity/electron-file-saver';
import { AgentDirectory } from './agents/agent-directory';
import { agentDefinitions } from './agents/agent-definitions';
import { AgentLoop } from './agents/agent-loop';
import { AgentSettingsStore } from './agents/agent-settings-store';
import { AgentWaker } from './agents/agent-waker';
import { AiNotifier } from './ai-notifier';
import { ApprovalGate } from './approvals/approval-gate';
import { AssistantEngine } from './assistant-engine';
import { AttachmentReader } from './attachments/attachment-reader';
import { ConnectionService } from './connections/connection-service';
import { ConnectionStore } from './connections/connection-store';
import { ContextLimits } from './context/context-limits';
import { ConversationStore } from './conversations/conversation-store';
import { IdSource } from './ids/id-source';
import { OllamaClient } from './ollama/ollama-client';
import { OllamaService } from './ollama/ollama-service';
import { PinnedOllamaInstaller } from './ollama/pinned-ollama-installer';
import { ActionPolicies } from './policy/action-policies';
import { ActionPolicyStore } from './policy/action-policy-store';
import { EchoModelProviderFactory } from './providers/echo/echo-model-provider-factory';
import type { FetchFunction } from './providers/fetch-function';
import { resilientFetch } from './providers/resilient-fetch';
import { sleep } from '../net/sleep';
import { HttpModelProviderFactory } from './providers/http-model-provider-factory';
import type { ModelProviderFactory } from './providers/model-provider-factory';
import { positiveNumber } from './positive-number';
import { PublisherAiNotifier } from './publisher-ai-notifier';
import { aiMigrations } from './storage/ai-migrations';
import { SuggestionStore } from './suggestions/suggestion-store';
import type { Clock } from './time/clock';
import { SystemClock } from './time/system-clock';
import { BackgroundAllowance } from './usage/background-allowance';
import { BackgroundBudgetStore } from './usage/background-budget-store';
import { DesktopBudgetPauseAlert } from './usage/desktop-budget-pause-alert';
import { ModelPriceBook } from './usage/model-price-book';
import { UsageStore } from './usage/usage-store';

const ollamaUrl: string = 'http://127.0.0.1:11434';

/**
 * The AI engine and the agents. Listed last in `feature-modules.ts`, so every part's actions are
 * registered before agents are offered them. Providers run in this process behind
 * `ModelProvider`, streaming Studio-like events, so each could later move into its own harness
 * process without the loop changing.
 */
export class AiModule extends FeatureModule {
  public readonly name: string = 'ai';
  public readonly migrations: ReadonlyArray<Migration> = aiMigrations;

  private engine: AssistantEngine | undefined = undefined;
  private waker: AgentWaker | undefined = undefined;
  private ollama: OllamaService | undefined = undefined;

  public async start(context: FeatureContext): Promise<void> {
    const clock: Clock = new SystemClock();
    const ids: IdSource = new IdSource();
    const fetcher: FetchFunction = resilientFetch(
      async (url: string, init: RequestInit): Promise<Response> => fetch(url, init),
      sleep,
      (): number => Date.now(),
    );
    const notifier: AiNotifier = new PublisherAiNotifier(context.events);
    // Only an unpackaged app run by the end-to-end tests may swap the real services for the echo.
    const isFake: boolean = !context.appInfo.isPackaged && process.env['ORBIT_FAKE_AI'] === '1';
    const factory: ModelProviderFactory = isFake
      ? new EchoModelProviderFactory()
      : new HttpModelProviderFactory(fetcher);

    const connections: ConnectionService = new ConnectionService(
      new ConnectionStore(context.database),
      context.secrets,
      factory,
      ids,
      clock,
    );
    const agents: AgentDirectory = new AgentDirectory(new AgentSettingsStore(context.database), connections);
    const policies: ActionPolicies = new ActionPolicies(new ActionPolicyStore(context.database), context.actions);
    await policies.load();
    const gate: ApprovalGate = new ApprovalGate(policies, ids, clock, notifier);
    const conversations: ConversationStore = new ConversationStore(context.database, clock);
    const suggestions: SuggestionStore = new SuggestionStore(context.database, ids, clock);
    const activity: ActivityLog = new ActivityLog(context.database, clock);
    const prices: ModelPriceBook = new ModelPriceBook(context.database);
    const usage: UsageStore = new UsageStore(context.database, clock, prices);
    const menus: ElectronMenuCommandSender = new ElectronMenuCommandSender(
      context.windows,
      context.events,
      context.logger,
    );
    const allowance: BackgroundAllowance = new BackgroundAllowance(
      new BackgroundBudgetStore(context.database),
      usage,
      clock,
      notifier,
      context.logger,
      new DesktopBudgetPauseAlert(new ElectronDesktopNotifier(), (): void => {
        void menus.send(MenuCommand.ShowBackgroundBudget);
      }),
    );
    await allowance.start();
    const loop: AgentLoop = new AgentLoop(
      context.actions,
      conversations,
      gate,
      activity,
      usage,
      suggestions,
      notifier,
      clock,
      ids,
      context.logger,
      new ContextLimits(isFake ? positiveNumber(process.env['ORBIT_FAKE_AI_MESSAGE_TOKENS']) : undefined),
      allowance,
    );
    const engine: AssistantEngine = new AssistantEngine(
      agents,
      loop,
      conversations,
      suggestions,
      context.actions,
      gate,
      activity,
      notifier,
      ids,
      clock,
      context.logger,
      new AttachmentReader(context.actions, ids),
      allowance,
    );
    this.engine = engine;
    const waker: AgentWaker = new AgentWaker(
      engine,
      clock,
      // The end-to-end tests may wake agents at once, to see the background budget at work.
      isFake && process.env['ORBIT_FAKE_AI_FAST_WAKE'] === '1'
        ? { batchDelayMs: 500, minIntervalMs: 500, maxBatch: 10 }
        : { batchDelayMs: 30_000, minIntervalMs: 2 * 60_000, maxBatch: 10 },
      context.logger,
    );
    waker.listen(context.orbitEvents, agentDefinitions);
    this.waker = waker;
    const ollama: OllamaService = new OllamaService(
      new OllamaClient(ollamaUrl, fetcher),
      new PinnedOllamaInstaller(join(context.userDataPath, 'ollama'), fetcher),
      notifier,
      clock,
      context.logger,
    );
    this.ollama = ollama;
    new AiHandlers(
      connections,
      agents,
      policies,
      engine,
      gate,
      activity,
      usage,
      allowance,
      ollama,
      new ElectronFileSaver(),
      prices,
    ).register(context.ipc);
  }

  public override async stop(): Promise<void> {
    this.waker?.stop();
    this.engine?.stopAll();
    await this.ollama?.stop();
  }
}
