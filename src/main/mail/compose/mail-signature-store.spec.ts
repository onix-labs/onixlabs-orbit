import type { Account } from '@shared/accounts/account';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { beforeEach, describe, expect, it } from 'vitest';

import type { InProcessDatabase } from '../../storage/in-process-database';
import { asAccountId } from '../../testing/as-account-id';
import { createMailTestDatabase } from '../../testing/create-mail-test-database';
import { MailSignatureStore } from './mail-signature-store';

const other: Account = { ...pretendAccount, id: asAccountId('account-other') };

describe('MailSignatureStore', (): void => {
  let database: InProcessDatabase;
  let store: MailSignatureStore;

  beforeEach(async (): Promise<void> => {
    database = await createMailTestDatabase();
    store = new MailSignatureStore(database);
  });

  it('gives every account a signature, empty until one is set', async (): Promise<void> => {
    await store.save({ accountId: pretendAccount.id, text: 'Ada\nOrbit', isOnReplies: true });

    expect(await store.list([pretendAccount, other])).toEqual([
      { accountId: pretendAccount.id, text: 'Ada\nOrbit', isOnReplies: true },
      { accountId: other.id, text: '', isOnReplies: false },
    ]);
  });

  it('forgets a signature cleared or whose account is removed', async (): Promise<void> => {
    await store.save({ accountId: pretendAccount.id, text: 'Ada', isOnReplies: false });
    await store.save({ accountId: other.id, text: 'Sam', isOnReplies: false });

    await store.save({ accountId: pretendAccount.id, text: '  ', isOnReplies: false });
    await store.forget(other.id);

    expect(await database.query("SELECT key FROM mail_settings WHERE key LIKE 'signature.%'", [])).toEqual([]);
  });

  it('ignores a stored value that is not a signature', async (): Promise<void> => {
    await database.transaction([
      {
        sql: "INSERT INTO mail_settings (key, value) VALUES ('signature.account-pretend', '{\"text\": 5}')",
        parameters: [],
      },
    ]);

    expect((await store.list([pretendAccount]))[0]?.text).toBe('');
  });
});
