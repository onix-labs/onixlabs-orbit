import type { ActionPolicyEntry } from '@shared/ai/action-policy-entry';
import type { ActivityEntry } from '@shared/ai/activity-entry';
import type { ActivityQuery } from '@shared/ai/activity-query';
import type { AddConnectionRequest } from '@shared/ai/add-connection-request';
import type { AgentSummary } from '@shared/ai/agent-summary';
import type { AiConnection } from '@shared/ai/ai-connection';
import type { ApprovalAnswer } from '@shared/ai/approval-answer';
import type { ApprovalRequest } from '@shared/ai/approval-request';
import type { ConnectionRequest } from '@shared/ai/connection-request';
import type { ConnectionTestResult } from '@shared/ai/connection-test-result';
import type { Conversation } from '@shared/ai/conversation';
import type { ConversationListRequest } from '@shared/ai/conversation-list-request';
import type { ConversationRequest } from '@shared/ai/conversation-request';
import type { ConversationSummary } from '@shared/ai/conversation-summary';
import type { ExportActivityRequest } from '@shared/ai/export-activity-request';
import { ExportFormat } from '@shared/ai/export-format';
import { AiPreset } from '@shared/ai/ai-preset';
import type { ModelPriceInfo } from '@shared/ai/model-price-info';
import type { OllamaModelRequest } from '@shared/ai/ollama-model-request';
import type { OllamaStatus } from '@shared/ai/ollama-status';
import type { SendMessageRequest } from '@shared/ai/send-message-request';
import type { SendMessageResult } from '@shared/ai/send-message-result';
import type { SetModelPriceRequest } from '@shared/ai/set-model-price-request';
import type { SetPolicyRequest } from '@shared/ai/set-policy-request';
import type { Suggestion } from '@shared/ai/suggestion';
import type { SuggestionListRequest } from '@shared/ai/suggestion-list-request';
import type { SuggestionRequest } from '@shared/ai/suggestion-request';
import type { UpdateAgentRequest } from '@shared/ai/update-agent-request';
import type { UpdateConnectionRequest } from '@shared/ai/update-connection-request';
import type { BackgroundBudget } from '@shared/ai/background-budget';
import type { BackgroundBudgetStatus } from '@shared/ai/background-budget-status';
import type { UsageQuery } from '@shared/ai/usage-query';
import type { UsageRow } from '@shared/ai/usage-row';
import { acceptSuggestionContract } from '@shared/ipc/contracts/accept-suggestion-contract';
import { addAiConnectionContract } from '@shared/ipc/contracts/add-ai-connection-contract';
import { answerApprovalContract } from '@shared/ipc/contracts/answer-approval-contract';
import { deleteConversationContract } from '@shared/ipc/contracts/delete-conversation-contract';
import { deleteOllamaModelContract } from '@shared/ipc/contracts/delete-ollama-model-contract';
import { dismissSuggestionContract } from '@shared/ipc/contracts/dismiss-suggestion-contract';
import { exportActivityContract } from '@shared/ipc/contracts/export-activity-contract';
import { getAiUsageContract } from '@shared/ipc/contracts/get-ai-usage-contract';
import { getBackgroundBudgetContract } from '@shared/ipc/contracts/get-background-budget-contract';
import { getConversationContract } from '@shared/ipc/contracts/get-conversation-contract';
import { getOllamaStatusContract } from '@shared/ipc/contracts/get-ollama-status-contract';
import { installOllamaContract } from '@shared/ipc/contracts/install-ollama-contract';
import { listActionPoliciesContract } from '@shared/ipc/contracts/list-action-policies-contract';
import { listActivityContract } from '@shared/ipc/contracts/list-activity-contract';
import { listAgentsContract } from '@shared/ipc/contracts/list-agents-contract';
import { listAiConnectionsContract } from '@shared/ipc/contracts/list-ai-connections-contract';
import { listApprovalsContract } from '@shared/ipc/contracts/list-approvals-contract';
import { listConversationsContract } from '@shared/ipc/contracts/list-conversations-contract';
import { listModelPricesContract } from '@shared/ipc/contracts/list-model-prices-contract';
import { listSuggestionsContract } from '@shared/ipc/contracts/list-suggestions-contract';
import { pullOllamaModelContract } from '@shared/ipc/contracts/pull-ollama-model-contract';
import { removeAiConnectionContract } from '@shared/ipc/contracts/remove-ai-connection-contract';
import { sendMessageContract } from '@shared/ipc/contracts/send-message-contract';
import { setActionPolicyContract } from '@shared/ipc/contracts/set-action-policy-contract';
import { setModelPriceContract } from '@shared/ipc/contracts/set-model-price-contract';
import { setBackgroundBudgetContract } from '@shared/ipc/contracts/set-background-budget-contract';
import { stopRunContract } from '@shared/ipc/contracts/stop-run-contract';
import { continueRunContract } from '@shared/ipc/contracts/continue-run-contract';
import { branchConversationContract } from '@shared/ipc/contracts/branch-conversation-contract';
import type { BranchConversationRequest } from '@shared/ai/branch-conversation-request';
import { testAiConnectionContract } from '@shared/ipc/contracts/test-ai-connection-contract';
import { updateAgentContract } from '@shared/ipc/contracts/update-agent-contract';
import { updateAiConnectionContract } from '@shared/ipc/contracts/update-ai-connection-contract';

import type { ActivityLog } from '../../ai/activity/activity-log';
import { activityToCsv } from '../../ai/activity/activity-to-csv';
import type { FileSaver } from '../../ai/activity/file-saver';
import type { AgentDirectory } from '../../ai/agents/agent-directory';
import type { ApprovalGate } from '../../ai/approvals/approval-gate';
import type { AssistantEngine } from '../../ai/assistant-engine';
import type { ConnectionService } from '../../ai/connections/connection-service';
import type { OllamaService } from '../../ai/ollama/ollama-service';
import type { ActionPolicies } from '../../ai/policy/action-policies';
import type { BackgroundAllowance } from '../../ai/usage/background-allowance';
import type { ModelPriceBook } from '../../ai/usage/model-price-book';
import type { UsageStore } from '../../ai/usage/usage-store';
import type { IpcRegistry } from '../ipc-registry';

/**
 * Answers the AI requests. Keys arrive in add and update requests and go straight to the secret
 * store; no answer ever carries one.
 */
export class AiHandlers {
  public constructor(
    private readonly connections: ConnectionService,
    private readonly agents: AgentDirectory,
    private readonly policies: ActionPolicies,
    private readonly engine: AssistantEngine,
    private readonly gate: ApprovalGate,
    private readonly activity: ActivityLog,
    private readonly usage: UsageStore,
    private readonly allowance: BackgroundAllowance,
    private readonly ollama: OllamaService,
    private readonly files: FileSaver,
    private readonly prices: ModelPriceBook,
  ) {}

  public register(registry: IpcRegistry): void {
    this.registerConnections(registry);
    this.registerOllama(registry);
    registry.handle(listAgentsContract, async (): Promise<ReadonlyArray<AgentSummary>> => this.agents.list());
    registry.handle(updateAgentContract, async (request: UpdateAgentRequest): Promise<AgentSummary> =>
      this.agents.update(request),
    );
    registry.handle(listActionPoliciesContract, async (): Promise<ReadonlyArray<ActionPolicyEntry>> =>
      Promise.resolve(this.policies.list()),
    );
    registry.handle(
      setActionPolicyContract,
      async (request: SetPolicyRequest): Promise<ReadonlyArray<ActionPolicyEntry>> =>
        this.policies.set(request.name, request.policy),
    );
    this.registerConversations(registry);
    registry.handle(listApprovalsContract, async (): Promise<ReadonlyArray<ApprovalRequest>> =>
      Promise.resolve(this.gate.list()),
    );
    registry.handle(answerApprovalContract, async (answer: ApprovalAnswer): Promise<ReadonlyArray<ApprovalRequest>> =>
      Promise.resolve(this.gate.answer(answer)),
    );
    this.registerSuggestions(registry);
    registry.handle(listActivityContract, async (query: ActivityQuery): Promise<ReadonlyArray<ActivityEntry>> =>
      this.activity.list(query),
    );
    registry.handle(exportActivityContract, async (request: ExportActivityRequest): Promise<boolean> =>
      this.exportActivity(request),
    );
    registry.handle(getAiUsageContract, async (query: UsageQuery): Promise<ReadonlyArray<UsageRow>> =>
      this.usage.list(query.days),
    );
    registry.handle(getBackgroundBudgetContract, async (): Promise<BackgroundBudgetStatus> => this.allowance.status());
    registry.handle(setBackgroundBudgetContract, async (budget: BackgroundBudget): Promise<BackgroundBudgetStatus> =>
      this.allowance.setBudget(budget),
    );
    registry.handle(listModelPricesContract, async (): Promise<ReadonlyArray<ModelPriceInfo>> => this.listPrices());
    registry.handle(
      setModelPriceContract,
      async (request: SetModelPriceRequest): Promise<ReadonlyArray<ModelPriceInfo>> => {
        await this.prices.set(request);
        return this.listPrices();
      },
    );
  }

  // Every model a connection offers; Ollama's run on this computer, so they cost nothing.
  private async listPrices(): Promise<ReadonlyArray<ModelPriceInfo>> {
    const connections: ReadonlyArray<AiConnection> = await this.connections.list();
    const local: ReadonlySet<string> = new Set<string>(
      connections
        .filter((connection: AiConnection): boolean => connection.preset === AiPreset.Ollama)
        .flatMap((connection: AiConnection): ReadonlyArray<string> => connection.models),
    );
    return this.prices.describe(
      connections.flatMap((connection: AiConnection): ReadonlyArray<string> => connection.models),
      local,
    );
  }

  private registerConnections(registry: IpcRegistry): void {
    registry.handle(listAiConnectionsContract, async (): Promise<ReadonlyArray<AiConnection>> =>
      this.connections.list(),
    );
    registry.handle(addAiConnectionContract, async (request: AddConnectionRequest): Promise<AiConnection> => {
      const added: AiConnection = await this.connections.add(request);
      await this.agents.offerConnection(added.id);
      return added;
    });
    registry.handle(updateAiConnectionContract, async (request: UpdateConnectionRequest): Promise<AiConnection> =>
      this.connections.update(request),
    );
    registry.handle(
      removeAiConnectionContract,
      async (request: ConnectionRequest): Promise<ReadonlyArray<AiConnection>> => {
        await this.agents.forgetConnection(request.id);
        return this.connections.remove(request.id);
      },
    );
    registry.handle(testAiConnectionContract, async (request: ConnectionRequest): Promise<ConnectionTestResult> =>
      this.connections.test(request.id),
    );
  }

  private registerOllama(registry: IpcRegistry): void {
    registry.handle(getOllamaStatusContract, async (): Promise<OllamaStatus> => this.ollama.status());
    registry.handle(installOllamaContract, async (): Promise<OllamaStatus> => this.ollama.install());
    registry.handle(pullOllamaModelContract, async (request: OllamaModelRequest): Promise<OllamaStatus> =>
      this.ollama.pull(request.model),
    );
    registry.handle(deleteOllamaModelContract, async (request: OllamaModelRequest): Promise<OllamaStatus> =>
      this.ollama.delete(request.model),
    );
  }

  private registerConversations(registry: IpcRegistry): void {
    registry.handle(
      listConversationsContract,
      async (request: ConversationListRequest): Promise<ReadonlyArray<ConversationSummary>> =>
        this.engine.list(request.agent),
    );
    registry.handle(getConversationContract, async (request: ConversationRequest): Promise<Conversation> =>
      this.engine.get(request.conversationId),
    );
    registry.handle(deleteConversationContract, async (request: ConversationRequest): Promise<boolean> =>
      this.engine.delete(request.conversationId),
    );
    registry.handle(sendMessageContract, async (request: SendMessageRequest): Promise<SendMessageResult> => ({
      conversationId: await this.engine.send(request),
    }));
    registry.handle(stopRunContract, async (request: ConversationRequest): Promise<boolean> =>
      Promise.resolve(this.engine.stop(request.conversationId)),
    );
    registry.handle(continueRunContract, async (request: ConversationRequest): Promise<boolean> => {
      await this.engine.resume(request.conversationId);
      return true;
    });
    registry.handle(
      branchConversationContract,
      async (request: BranchConversationRequest): Promise<SendMessageResult> => ({
        conversationId: await this.engine.branch(request),
      }),
    );
  }

  private registerSuggestions(registry: IpcRegistry): void {
    registry.handle(
      listSuggestionsContract,
      async (request: SuggestionListRequest): Promise<ReadonlyArray<Suggestion>> =>
        this.engine.listSuggestions(request.includeClosed),
    );
    registry.handle(acceptSuggestionContract, async (request: SuggestionRequest): Promise<Suggestion> =>
      this.engine.accept(request.id),
    );
    registry.handle(dismissSuggestionContract, async (request: SuggestionRequest): Promise<Suggestion> =>
      this.engine.dismiss(request.id),
    );
  }

  private async exportActivity(request: ExportActivityRequest): Promise<boolean> {
    const entries: ReadonlyArray<ActivityEntry> = await this.activity.all();
    const day: string = new Date().toISOString().slice(0, 10);
    return request.format === ExportFormat.Csv
      ? this.files.save(`orbit-activity-${day}.csv`, activityToCsv(entries))
      : this.files.save(`orbit-activity-${day}.json`, `${JSON.stringify(entries, undefined, 2)}\n`);
  }
}
