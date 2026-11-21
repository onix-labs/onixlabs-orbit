import { UserAgentPreset } from '@shared/browser/user-agent-preset';
import type { UserAgentRule } from '@shared/browser/user-agent-rule';
import { enumMemberOf } from '@shared/models/enum-member-of';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { textOf } from '../storage/text-of';

/**
 * The sites the user gives another User-Agent, in SQLite, with every rule also kept in memory: the
 * identity is decided for every request, synchronously. A rule for a site with a built-in rule
 * takes its place.
 */
export class UserAgentRuleStore {
  private current: ReadonlyArray<UserAgentRule> = [];

  public constructor(
    private readonly database: Database,
    private readonly now: () => number = Date.now,
  ) {}

  /** The user's rules, oldest first. */
  public get rules(): ReadonlyArray<UserAgentRule> {
    return this.current;
  }

  public async load(): Promise<void> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT host, preset FROM user_agent_rules ORDER BY created_at, host',
      [],
    );
    // A rule with a preset this version doesn't know (after a downgrade) is left out, not guessed.
    this.current = rows.flatMap((row: SqliteRow): Array<UserAgentRule> => {
      const preset: UserAgentPreset | undefined = enumMemberOf(Object.values(UserAgentPreset), textOf(row, 'preset'));
      return preset === undefined ? [] : [{ host: textOf(row, 'host'), preset }];
    });
  }

  /**
   * Keeps a rule, replacing the user's rule for the same site if there is one.
   * @param rule The rule; its host is already in the form rules are kept in.
   */
  public async set(rule: UserAgentRule): Promise<void> {
    await this.database.transaction([
      {
        sql: 'INSERT INTO user_agent_rules (host, preset, created_at) VALUES (?, ?, ?) ON CONFLICT (host) DO UPDATE SET preset = excluded.preset',
        parameters: [rule.host, rule.preset, this.now()],
      },
    ]);
    const index: number = this.current.findIndex((kept: UserAgentRule): boolean => kept.host === rule.host);
    this.current =
      index === -1
        ? [...this.current, rule]
        : this.current.map((kept: UserAgentRule, at: number): UserAgentRule => (at === index ? rule : kept));
  }

  public async remove(host: string): Promise<void> {
    await this.database.transaction([{ sql: 'DELETE FROM user_agent_rules WHERE host = ?', parameters: [host] }]);
    this.current = this.current.filter((kept: UserAgentRule): boolean => kept.host !== host);
  }
}
