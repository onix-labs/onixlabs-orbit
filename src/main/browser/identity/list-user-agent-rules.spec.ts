import { UserAgentPreset } from '@shared/browser/user-agent-preset';
import { describe, expect, it } from 'vitest';

import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { browserMigrations } from '../storage/browser-migrations';
import { defaultUserAgentOverrides } from './default-user-agent-overrides';
import { listUserAgentRules } from '@shared/browser/list-user-agent-rules';
import { UserAgentRuleStore } from './user-agent-rule-store';

describe('UserAgentRuleStore and listUserAgentRules', (): void => {
  it('keeps the user’s rules, and lists the built-in ones as the user changed them', async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
    const store: UserAgentRuleStore = new UserAgentRuleStore(database);
    await store.load();
    expect(listUserAgentRules(defaultUserAgentOverrides, store.rules)).toEqual([
      {
        host: 'web.whatsapp.com',
        preset: UserAgentPreset.Chromium,
        builtInPreset: UserAgentPreset.Chromium,
        isUserRule: false,
      },
    ]);

    await store.set({ host: '*.legacy.example', preset: UserAgentPreset.Safari });
    await store.set({ host: 'web.whatsapp.com', preset: UserAgentPreset.Chrome });
    await store.set({ host: '*.legacy.example', preset: UserAgentPreset.Chrome });
    const reloaded: UserAgentRuleStore = new UserAgentRuleStore(database);
    await reloaded.load();
    expect(listUserAgentRules(defaultUserAgentOverrides, reloaded.rules)).toEqual([
      {
        host: 'web.whatsapp.com',
        preset: UserAgentPreset.Chrome,
        builtInPreset: UserAgentPreset.Chromium,
        isUserRule: true,
      },
      { host: '*.legacy.example', preset: UserAgentPreset.Chrome, builtInPreset: undefined, isUserRule: true },
    ]);

    await reloaded.remove('web.whatsapp.com');
    expect(listUserAgentRules(defaultUserAgentOverrides, reloaded.rules)[0]?.isUserRule).toBe(false);
  });

  it('leaves out a rule whose identity it doesn’t know', async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
    await database.transaction([
      {
        sql: 'INSERT INTO user_agent_rules (host, preset, created_at) VALUES (?, ?, ?)',
        parameters: ['a.example', 'netscape', 1],
      },
    ]);
    const store: UserAgentRuleStore = new UserAgentRuleStore(database);
    await store.load();
    expect(store.rules).toEqual([]);
  });
});
