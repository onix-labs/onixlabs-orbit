import type { ActionPolicyEntry } from '@shared/ai/action-policy-entry';
import type { ActivityEntry } from '@shared/ai/activity-entry';
import type { ActivityQuery } from '@shared/ai/activity-query';
import type { AddConnectionRequest } from '@shared/ai/add-connection-request';
import type { AgentEvent } from '@shared/ai/agent-event';
import type { AgentEventListener } from '@shared/ai/agent-event-listener';
import type { AgentSummary } from '@shared/ai/agent-summary';
import type { AiConnection } from '@shared/ai/ai-connection';
import type { ApprovalAnswer } from '@shared/ai/approval-answer';
import type { ApprovalRequest } from '@shared/ai/approval-request';
import type { ApprovalsChangedListener } from '@shared/ai/approvals-changed-listener';
import type { BackgroundBudget } from '@shared/ai/background-budget';
import type { BackgroundBudgetListener } from '@shared/ai/background-budget-listener';
import type { BackgroundBudgetStatus } from '@shared/ai/background-budget-status';
import type { ConnectionRequest } from '@shared/ai/connection-request';
import type { ConnectionTestResult } from '@shared/ai/connection-test-result';
import type { Conversation } from '@shared/ai/conversation';
import type { ConversationListRequest } from '@shared/ai/conversation-list-request';
import type { ConversationRequest } from '@shared/ai/conversation-request';
import type { ConversationSummary } from '@shared/ai/conversation-summary';
import type { ExportActivityRequest } from '@shared/ai/export-activity-request';
import type { ModelPriceInfo } from '@shared/ai/model-price-info';
import type { OllamaModelRequest } from '@shared/ai/ollama-model-request';
import type { OllamaProgress } from '@shared/ai/ollama-progress';
import type { OllamaProgressListener } from '@shared/ai/ollama-progress-listener';
import type { OllamaStatus } from '@shared/ai/ollama-status';
import type { SendMessageRequest } from '@shared/ai/send-message-request';
import type { SendMessageResult } from '@shared/ai/send-message-result';
import type { SetModelPriceRequest } from '@shared/ai/set-model-price-request';
import type { SetPolicyRequest } from '@shared/ai/set-policy-request';
import type { Suggestion } from '@shared/ai/suggestion';
import type { SuggestionListRequest } from '@shared/ai/suggestion-list-request';
import type { SuggestionRequest } from '@shared/ai/suggestion-request';
import type { SuggestionsChangedListener } from '@shared/ai/suggestions-changed-listener';
import type { UpdateAgentRequest } from '@shared/ai/update-agent-request';
import type { UpdateConnectionRequest } from '@shared/ai/update-connection-request';
import type { UsageQuery } from '@shared/ai/usage-query';
import type { UsageRow } from '@shared/ai/usage-row';
import type { AiApi } from '@shared/ipc/ai-api';
import { acceptSuggestionContract } from '@shared/ipc/contracts/accept-suggestion-contract';
import { addAiConnectionContract } from '@shared/ipc/contracts/add-ai-connection-contract';
import { agentEventContract } from '@shared/ipc/contracts/agent-event-contract';
import { answerApprovalContract } from '@shared/ipc/contracts/answer-approval-contract';
import { backgroundBudgetChangedContract } from '@shared/ipc/contracts/background-budget-changed-contract';
import { approvalsChangedContract } from '@shared/ipc/contracts/approvals-changed-contract';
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
import { ollamaProgressContract } from '@shared/ipc/contracts/ollama-progress-contract';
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
import { suggestionsChangedContract } from '@shared/ipc/contracts/suggestions-changed-contract';
import { testAiConnectionContract } from '@shared/ipc/contracts/test-ai-connection-contract';
import { updateAgentContract } from '@shared/ipc/contracts/update-agent-contract';
import { updateAiConnectionContract } from '@shared/ipc/contracts/update-ai-connection-contract';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

import { createInvoker } from './create-invoker';
import { createSubscriber } from './create-subscriber';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';
import type { Subscriber } from './subscriber';

/**
 * Builds the AI part of `window.orbit`.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createAiApi(port: IpcRendererPort): AiApi {
  const listConnections: Invoker<undefined, ReadonlyArray<AiConnection>> = createInvoker(
    port,
    listAiConnectionsContract,
  );
  const addConnection: Invoker<AddConnectionRequest, AiConnection> = createInvoker(port, addAiConnectionContract);
  const updateConnection: Invoker<UpdateConnectionRequest, AiConnection> = createInvoker(
    port,
    updateAiConnectionContract,
  );
  const removeConnection: Invoker<ConnectionRequest, ReadonlyArray<AiConnection>> = createInvoker(
    port,
    removeAiConnectionContract,
  );
  const testConnection: Invoker<ConnectionRequest, ConnectionTestResult> = createInvoker(
    port,
    testAiConnectionContract,
  );
  const getOllamaStatus: Invoker<undefined, OllamaStatus> = createInvoker(port, getOllamaStatusContract);
  const installOllama: Invoker<undefined, OllamaStatus> = createInvoker(port, installOllamaContract);
  const pullOllamaModel: Invoker<OllamaModelRequest, OllamaStatus> = createInvoker(port, pullOllamaModelContract);
  const deleteOllamaModel: Invoker<OllamaModelRequest, OllamaStatus> = createInvoker(port, deleteOllamaModelContract);
  const onOllamaProgress: Subscriber<OllamaProgress> = createSubscriber(port, ollamaProgressContract);
  const listAgents: Invoker<undefined, ReadonlyArray<AgentSummary>> = createInvoker(port, listAgentsContract);
  const updateAgent: Invoker<UpdateAgentRequest, AgentSummary> = createInvoker(port, updateAgentContract);
  const listPolicies: Invoker<undefined, ReadonlyArray<ActionPolicyEntry>> = createInvoker(
    port,
    listActionPoliciesContract,
  );
  const setPolicy: Invoker<SetPolicyRequest, ReadonlyArray<ActionPolicyEntry>> = createInvoker(
    port,
    setActionPolicyContract,
  );
  const listConversations: Invoker<ConversationListRequest, ReadonlyArray<ConversationSummary>> = createInvoker(
    port,
    listConversationsContract,
  );
  const getConversation: Invoker<ConversationRequest, Conversation> = createInvoker(port, getConversationContract);
  const deleteConversation: Invoker<ConversationRequest, boolean> = createInvoker(port, deleteConversationContract);
  const sendMessage: Invoker<SendMessageRequest, SendMessageResult> = createInvoker(port, sendMessageContract);
  const stopRun: Invoker<ConversationRequest, boolean> = createInvoker(port, stopRunContract);
  const continueRun: Invoker<ConversationRequest, boolean> = createInvoker(port, continueRunContract);
  const branchConversation: Invoker<BranchConversationRequest, SendMessageResult> = createInvoker(
    port,
    branchConversationContract,
  );
  const onAgentEvent: Subscriber<AgentEvent> = createSubscriber(port, agentEventContract);
  const listApprovals: Invoker<undefined, ReadonlyArray<ApprovalRequest>> = createInvoker(port, listApprovalsContract);
  const answerApproval: Invoker<ApprovalAnswer, ReadonlyArray<ApprovalRequest>> = createInvoker(
    port,
    answerApprovalContract,
  );
  const onApprovalsChanged: Subscriber<ReadonlyArray<ApprovalRequest>> = createSubscriber(
    port,
    approvalsChangedContract,
  );
  const listSuggestions: Invoker<SuggestionListRequest, ReadonlyArray<Suggestion>> = createInvoker(
    port,
    listSuggestionsContract,
  );
  const acceptSuggestion: Invoker<SuggestionRequest, Suggestion> = createInvoker(port, acceptSuggestionContract);
  const dismissSuggestion: Invoker<SuggestionRequest, Suggestion> = createInvoker(port, dismissSuggestionContract);
  const onSuggestionsChanged: Subscriber<ReadonlyArray<Suggestion>> = createSubscriber(
    port,
    suggestionsChangedContract,
  );
  const listActivity: Invoker<ActivityQuery, ReadonlyArray<ActivityEntry>> = createInvoker(port, listActivityContract);
  const exportActivity: Invoker<ExportActivityRequest, boolean> = createInvoker(port, exportActivityContract);
  const getUsage: Invoker<UsageQuery, ReadonlyArray<UsageRow>> = createInvoker(port, getAiUsageContract);
  const getBackgroundBudget: Invoker<undefined, BackgroundBudgetStatus> = createInvoker(
    port,
    getBackgroundBudgetContract,
  );
  const setBackgroundBudget: Invoker<BackgroundBudget, BackgroundBudgetStatus> = createInvoker(
    port,
    setBackgroundBudgetContract,
  );
  const onBackgroundBudgetChanged: Subscriber<BackgroundBudgetStatus> = createSubscriber(
    port,
    backgroundBudgetChangedContract,
  );
  const listModelPrices: Invoker<undefined, ReadonlyArray<ModelPriceInfo>> = createInvoker(
    port,
    listModelPricesContract,
  );
  const setModelPrice: Invoker<SetModelPriceRequest, ReadonlyArray<ModelPriceInfo>> = createInvoker(
    port,
    setModelPriceContract,
  );
  return {
    listConnections: async (): Promise<ReadonlyArray<AiConnection>> => listConnections(undefined),
    addConnection: async (request: AddConnectionRequest): Promise<AiConnection> => addConnection(request),
    updateConnection: async (request: UpdateConnectionRequest): Promise<AiConnection> => updateConnection(request),
    removeConnection: async (request: ConnectionRequest): Promise<ReadonlyArray<AiConnection>> =>
      removeConnection(request),
    testConnection: async (request: ConnectionRequest): Promise<ConnectionTestResult> => testConnection(request),
    getOllamaStatus: async (): Promise<OllamaStatus> => getOllamaStatus(undefined),
    installOllama: async (): Promise<OllamaStatus> => installOllama(undefined),
    pullOllamaModel: async (request: OllamaModelRequest): Promise<OllamaStatus> => pullOllamaModel(request),
    deleteOllamaModel: async (request: OllamaModelRequest): Promise<OllamaStatus> => deleteOllamaModel(request),
    onOllamaProgress: (listener: OllamaProgressListener): Unsubscribe => onOllamaProgress(listener),
    listAgents: async (): Promise<ReadonlyArray<AgentSummary>> => listAgents(undefined),
    updateAgent: async (request: UpdateAgentRequest): Promise<AgentSummary> => updateAgent(request),
    listPolicies: async (): Promise<ReadonlyArray<ActionPolicyEntry>> => listPolicies(undefined),
    setPolicy: async (request: SetPolicyRequest): Promise<ReadonlyArray<ActionPolicyEntry>> => setPolicy(request),
    listConversations: async (request: ConversationListRequest): Promise<ReadonlyArray<ConversationSummary>> =>
      listConversations(request),
    getConversation: async (request: ConversationRequest): Promise<Conversation> => getConversation(request),
    deleteConversation: async (request: ConversationRequest): Promise<boolean> => deleteConversation(request),
    sendMessage: async (request: SendMessageRequest): Promise<SendMessageResult> => sendMessage(request),
    stopRun: async (request: ConversationRequest): Promise<boolean> => stopRun(request),
    continueRun: async (request: ConversationRequest): Promise<boolean> => continueRun(request),
    branchConversation: async (request: BranchConversationRequest): Promise<SendMessageResult> =>
      branchConversation(request),
    onAgentEvent: (listener: AgentEventListener): Unsubscribe => onAgentEvent(listener),
    listApprovals: async (): Promise<ReadonlyArray<ApprovalRequest>> => listApprovals(undefined),
    answerApproval: async (answer: ApprovalAnswer): Promise<ReadonlyArray<ApprovalRequest>> => answerApproval(answer),
    onApprovalsChanged: (listener: ApprovalsChangedListener): Unsubscribe => onApprovalsChanged(listener),
    listSuggestions: async (request: SuggestionListRequest): Promise<ReadonlyArray<Suggestion>> =>
      listSuggestions(request),
    acceptSuggestion: async (request: SuggestionRequest): Promise<Suggestion> => acceptSuggestion(request),
    dismissSuggestion: async (request: SuggestionRequest): Promise<Suggestion> => dismissSuggestion(request),
    onSuggestionsChanged: (listener: SuggestionsChangedListener): Unsubscribe => onSuggestionsChanged(listener),
    listActivity: async (query: ActivityQuery): Promise<ReadonlyArray<ActivityEntry>> => listActivity(query),
    exportActivity: async (request: ExportActivityRequest): Promise<boolean> => exportActivity(request),
    getUsage: async (query: UsageQuery): Promise<ReadonlyArray<UsageRow>> => getUsage(query),
    getBackgroundBudget: async (): Promise<BackgroundBudgetStatus> => getBackgroundBudget(undefined),
    setBackgroundBudget: async (budget: BackgroundBudget): Promise<BackgroundBudgetStatus> =>
      setBackgroundBudget(budget),
    onBackgroundBudgetChanged: (listener: BackgroundBudgetListener): Unsubscribe => onBackgroundBudgetChanged(listener),
    listModelPrices: async (): Promise<ReadonlyArray<ModelPriceInfo>> => listModelPrices(undefined),
    setModelPrice: async (request: SetModelPriceRequest): Promise<ReadonlyArray<ModelPriceInfo>> =>
      setModelPrice(request),
  };
}
