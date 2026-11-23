import { describe, expect, it } from 'vitest';

import { createMailTestDatabase } from '../../testing/create-mail-test-database';
import { ComposeSettingsStore } from './compose-settings-store';

describe('ComposeSettingsStore', (): void => {
  it('writes replies above the quote until told otherwise, and keeps the choice', async (): Promise<void> => {
    const store: ComposeSettingsStore = new ComposeSettingsStore(await createMailTestDatabase());

    expect(await store.read()).toEqual({ isReplyBelowQuote: false });
    await store.save({ isReplyBelowQuote: true });

    expect(await store.read()).toEqual({ isReplyBelowQuote: true });
  });
});
