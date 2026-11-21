import type { UserAgentRuleEntry } from '../../browser/user-agent-rule-entry';
import { userAgentRuleEntriesSchema } from '../../browser/user-agent-rule-entries-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the sites given another User-Agent: Orbit's built-in rules and the user's own.
 */
export const listUserAgentRulesContract: InvokeContract<EmptyRequest, ReadonlyArray<UserAgentRuleEntry>> = {
  channel: IpcChannel.BrowserListUserAgentRules,
  request: emptyRequestSchema,
  response: userAgentRuleEntriesSchema,
};
