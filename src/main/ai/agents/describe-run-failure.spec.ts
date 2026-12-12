import { describe, expect, it } from 'vitest';

import { AiSetupError } from '../ai-setup-error';
import { ProviderError } from '../providers/provider-error';
import { describeRunFailure } from './describe-run-failure';

describe('describeRunFailure', (): void => {
  it('says the key was not accepted for a 401 or a 403', (): void => {
    expect(describeRunFailure(new ProviderError('The service answered 401: invalid x-api-key', 401))).toContain(
      'did not accept the key',
    );
    expect(describeRunFailure(new ProviderError('The service answered 403.', 403))).toContain('did not accept the key');
  });

  it('says the account is out of credit, whatever status the service chose for it', (): void => {
    expect(describeRunFailure(new ProviderError('The service answered 402.', 402))).toContain('out of credit');
    expect(
      describeRunFailure(new ProviderError('The service answered 429: You exceeded your current quota', 429)),
    ).toContain('out of credit');
    expect(
      describeRunFailure(new ProviderError('The service answered 400: Your credit balance is too low', 400)),
    ).toContain('out of credit');
  });

  it('says the model is not known', (): void => {
    expect(describeRunFailure(new ProviderError('The service answered 404.', 404))).toContain(
      'does not know this model',
    );
    expect(describeRunFailure(new ProviderError('The service answered 400: model "gpt-9" not found', 400))).toContain(
      'does not know this model',
    );
  });

  it('says to wait when the service is busy or broken', (): void => {
    expect(describeRunFailure(new ProviderError('The service answered 429.', 429))).toContain('Wait a moment');
    expect(describeRunFailure(new ProviderError('The service answered 529: Overloaded', 529))).toContain(
      'having trouble',
    );
  });

  it('keeps a message that already says what is wrong', (): void => {
    expect(
      describeRunFailure(
        new ProviderError('Could not reach api.anthropic.com. Check the internet connection.', undefined),
      ),
    ).toBe('Could not reach api.anthropic.com. Check the internet connection.');
    expect(describeRunFailure(new AiSetupError('Choose a model for the Email agent in Assistant settings.'))).toBe(
      'Choose a model for the Email agent in Assistant settings.',
    );
  });

  it('hides anything that looks like a key in other failures', (): void => {
    expect(describeRunFailure(new Error('Bad key sk-ant-abcdefghijklmnopqrstuvwxyz0123456789'))).not.toContain(
      'abcdefghijklmnopqrstuvwxyz',
    );
  });
});
