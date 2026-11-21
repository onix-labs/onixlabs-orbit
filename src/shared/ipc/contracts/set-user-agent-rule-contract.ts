import type { UserAgentRule } from '../../browser/user-agent-rule';
import type { UserAgentRuleEntry } from '../../browser/user-agent-rule-entry';
import { userAgentRuleEntriesSchema } from '../../browser/user-agent-rule-entries-schema';
import { userAgentRuleSchema } from '../../browser/user-agent-rule-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Gives a site another User-Agent (or, for a site with a built-in rule, changes it). Pages loaded
 * from then on get it. Answers with every rule.
 */
export const setUserAgentRuleContract: InvokeContract<UserAgentRule, ReadonlyArray<UserAgentRuleEntry>> = {
  channel: IpcChannel.BrowserSetUserAgentRule,
  request: userAgentRuleSchema,
  response: userAgentRuleEntriesSchema,
};
