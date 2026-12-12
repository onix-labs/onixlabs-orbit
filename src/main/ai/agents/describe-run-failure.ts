import { redactSecrets } from '@shared/redaction/redact-secrets';

import { AiSetupError } from '../ai-setup-error';
import { ProviderError } from '../providers/provider-error';

const outOfCredit: RegExp = /credit|quota|billing|balance|insufficient|payment/i;
const unknownModel: RegExp = /model.*(not[ _]found|does not exist|not exist|unknown|not supported)|no such model/i;

/**
 * Says in one plain line why a run failed, for the user. The common failures (a wrong key, an
 * account out of credit, a model the service does not know, a busy or broken service) get a
 * sentence that says what to do; network failures and setup problems already say it; anything else
 * keeps its own message, with secrets hidden.
 * @param error What the run threw.
 * @returns Returns the message.
 */
export function describeRunFailure(error: unknown): string {
  if (error instanceof AiSetupError) {
    return error.message;
  }
  if (!(error instanceof ProviderError)) {
    return redactSecrets(error instanceof Error ? error.message : 'The agent failed.').slice(0, 500);
  }
  const status: number | undefined = error.status;
  const message: string = error.message;
  // Checked before the status: OpenAI says "insufficient quota" with a 429, Anthropic says "credit
  // balance is too low" with a 400.
  if (status === 402 || (status !== undefined && outOfCredit.test(message))) {
    return 'The AI account is out of credit. Add credit with the service, then try again.';
  }
  if (status === 401 || status === 403) {
    return 'The AI service did not accept the key. Check the connection’s key in Assistant settings.';
  }
  if (status === 404 || unknownModel.test(message)) {
    return 'The AI service does not know this model. Choose another model for the agent in Assistant settings.';
  }
  if (status === 429) {
    return 'The AI service is busy, or the account has reached its limit for now. Wait a moment, then try again.';
  }
  if (status !== undefined && status >= 500) {
    return 'The AI service is having trouble. Try again in a moment.';
  }
  return redactSecrets(message).slice(0, 500);
}
