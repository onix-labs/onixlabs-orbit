import { describe, expect, it } from 'vitest';

import { readErrorMessage } from './read-error-message';

describe('readErrorMessage', (): void => {
  it('shows a provider’s own error message', async (): Promise<void> => {
    const response: Response = new Response(JSON.stringify({ error: { message: 'invalid x-api-key' } }), {
      status: 401,
    });
    await expect(readErrorMessage(response)).resolves.toBe('The service answered 401: invalid x-api-key');
  });

  it('leaves out a body that is not a provider’s error', async (): Promise<void> => {
    const response: Response = new Response('<html><title>Router admin</title>secret config</html>', {
      status: 404,
    });
    await expect(readErrorMessage(response)).resolves.toBe('The service answered 404.');
  });
});
