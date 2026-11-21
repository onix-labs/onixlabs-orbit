import type { UserAgentRuleEntry } from '../../browser/user-agent-rule-entry';
import type { UserAgentRuleHostRequest } from '../../browser/user-agent-rule-host-request';
import { userAgentRuleEntriesSchema } from '../../browser/user-agent-rule-entries-schema';
import { userAgentRuleHostRequestSchema } from '../../browser/user-agent-rule-host-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Removes the user's rule for a site: the site gets Orbit's own identity again, or its built-in
 * rule's. Answers with every rule.
 */
export const removeUserAgentRuleContract: InvokeContract<
  UserAgentRuleHostRequest,
  ReadonlyArray<UserAgentRuleEntry>
> = {
  channel: IpcChannel.BrowserRemoveUserAgentRule,
  request: userAgentRuleHostRequestSchema,
  response: userAgentRuleEntriesSchema,
};
