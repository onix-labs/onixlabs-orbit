import type { ActionPolicyEntry } from '../ai/action-policy-entry';
import type { ActivityEntry } from '../ai/activity-entry';
import type { ActivityQuery } from '../ai/activity-query';
import type { AddConnectionRequest } from '../ai/add-connection-request';
import type { AgentEventListener } from '../ai/agent-event-listener';
import type { AgentSummary } from '../ai/agent-summary';
import type { AiConnection } from '../ai/ai-connection';
import type { BackgroundBudget } from '../ai/background-budget';
import type { BackgroundBudgetListener } from '../ai/background-budget-listener';
import type { BackgroundBudgetStatus } from '../ai/background-budget-status';
import type { ApprovalAnswer } from '../ai/approval-answer';
import type { ApprovalRequest } from '../ai/approval-request';
import type { ApprovalsChangedListener } from '../ai/approvals-changed-listener';
import type { BranchConversationRequest } from '../ai/branch-conversation-request';
import type { ConnectionRequest } from '../ai/connection-request';
import type { ConnectionTestResult } from '../ai/connection-test-result';
import type { Conversation } from '../ai/conversation';
import type { ConversationListRequest } from '../ai/conversation-list-request';
import type { ConversationRequest } from '../ai/conversation-request';
import type { ConversationSummary } from '../ai/conversation-summary';
import type { ExportActivityRequest } from '../ai/export-activity-request';
import type { ModelPriceInfo } from '../ai/model-price-info';
import type { OllamaModelRequest } from '../ai/ollama-model-request';
import type { OllamaProgressListener } from '../ai/ollama-progress-listener';
import type { OllamaStatus } from '../ai/ollama-status';
import type { SendMessageRequest } from '../ai/send-message-request';
import type { SendMessageResult } from '../ai/send-message-result';
import type { SetModelPriceRequest } from '../ai/set-model-price-request';
import type { SetPolicyRequest } from '../ai/set-policy-request';
import type { Suggestion } from '../ai/suggestion';
import type { SuggestionListRequest } from '../ai/suggestion-list-request';
import type { SuggestionRequest } from '../ai/suggestion-request';
import type { SuggestionsChangedListener } from '../ai/suggestions-changed-listener';
import type { UpdateAgentRequest } from '../ai/update-agent-request';
import type { UpdateConnectionRequest } from '../ai/update-connection-request';
import type { UsageQuery } from '../ai/usage-query';
import type { UsageRow } from '../ai/usage-row';
import type { Unsubscribe } from './unsubscribe';

/**
 * The AI engine and the agents: connections, Ollama, agents, rules, conversations, approvals,
 * suggestions, the activity log, usage and the background budget. Keys go in and never come back out.
 */
export interface AiApi {
  listConnections(): Promise<ReadonlyArray<AiConnection>>;
  addConnection(request: AddConnectionRequest): Promise<AiConnection>;
  updateConnection(request: UpdateConnectionRequest): Promise<AiConnection>;
  removeConnection(request: ConnectionRequest): Promise<ReadonlyArray<AiConnection>>;
  testConnection(request: ConnectionRequest): Promise<ConnectionTestResult>;
  getOllamaStatus(): Promise<OllamaStatus>;
  installOllama(): Promise<OllamaStatus>;
  pullOllamaModel(request: OllamaModelRequest): Promise<OllamaStatus>;
  deleteOllamaModel(request: OllamaModelRequest): Promise<OllamaStatus>;
  onOllamaProgress(listener: OllamaProgressListener): Unsubscribe;
  listAgents(): Promise<ReadonlyArray<AgentSummary>>;
  updateAgent(request: UpdateAgentRequest): Promise<AgentSummary>;
  listPolicies(): Promise<ReadonlyArray<ActionPolicyEntry>>;
  setPolicy(request: SetPolicyRequest): Promise<ReadonlyArray<ActionPolicyEntry>>;
  listConversations(request: ConversationListRequest): Promise<ReadonlyArray<ConversationSummary>>;
  getConversation(request: ConversationRequest): Promise<Conversation>;
  deleteConversation(request: ConversationRequest): Promise<boolean>;
  sendMessage(request: SendMessageRequest): Promise<SendMessageResult>;
  stopRun(request: ConversationRequest): Promise<boolean>;
  /** Lets the agent go on where it left off (the step limit, a stop or a failure). */
  continueRun(request: ConversationRequest): Promise<boolean>;
  /** Asks again from an earlier question, in a new conversation. */
  branchConversation(request: BranchConversationRequest): Promise<SendMessageResult>;
  onAgentEvent(listener: AgentEventListener): Unsubscribe;
  listApprovals(): Promise<ReadonlyArray<ApprovalRequest>>;
  answerApproval(answer: ApprovalAnswer): Promise<ReadonlyArray<ApprovalRequest>>;
  onApprovalsChanged(listener: ApprovalsChangedListener): Unsubscribe;
  listSuggestions(request: SuggestionListRequest): Promise<ReadonlyArray<Suggestion>>;
  acceptSuggestion(request: SuggestionRequest): Promise<Suggestion>;
  dismissSuggestion(request: SuggestionRequest): Promise<Suggestion>;
  onSuggestionsChanged(listener: SuggestionsChangedListener): Unsubscribe;
  listActivity(query: ActivityQuery): Promise<ReadonlyArray<ActivityEntry>>;
  exportActivity(request: ExportActivityRequest): Promise<boolean>;
  getUsage(query: UsageQuery): Promise<ReadonlyArray<UsageRow>>;
  getBackgroundBudget(): Promise<BackgroundBudgetStatus>;
  setBackgroundBudget(budget: BackgroundBudget): Promise<BackgroundBudgetStatus>;
  onBackgroundBudgetChanged(listener: BackgroundBudgetListener): Unsubscribe;
  /** What every connected model costs, or that its price is unknown. */
  listModelPrices(): Promise<ReadonlyArray<ModelPriceInfo>>;
  setModelPrice(request: SetModelPriceRequest): Promise<ReadonlyArray<ModelPriceInfo>>;
}
