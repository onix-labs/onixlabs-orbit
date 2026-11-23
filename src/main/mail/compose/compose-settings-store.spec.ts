import { describe, expect, it } from 'vitest';

import { createMailTestDatabase } from '../../testing/create-mail-test-database';
import { ComposeSettingsStore } from './compose-settings-store';

describe('ComposeSettingsStore', (): void => {
  it('writes replies above the quote and sends at once until told otherwise, and keeps the choice', async (): Promise<void> => {
    const store: ComposeSettingsStore = new ComposeSettingsStore(await createMailTestDatabase());

    expect(await store.read()).toEqual({ isReplyBelowQuote: false, undoSendSeconds: 0 });
    await store.save({ isReplyBelowQuote: true, undoSendSeconds: 10 });

    expect(await store.read()).toEqual({ isReplyBelowQuote: true, undoSendSeconds: 10 });
  });
});
