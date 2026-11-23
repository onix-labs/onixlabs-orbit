import type { MailAddress } from '@shared/mail/mail-address';
import { isEmailAddress } from '@shared/mail/is-email-address';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { SqliteStatement } from '../../storage/sqlite-statement';

/** Writing to someone counts for more than hearing from them. */
const writtenWeight: number = 3;
const heardWeight: number = 1;

function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (character: string): string => `\\${character}`);
}

/**
 * The people the user has written to or heard from, kept on this computer only, to suggest as an
 * address is typed. Each is counted, and the most used and most recent come first.
 */
export class MailContactStore {
  public constructor(
    private readonly database: Database,
    private readonly now: () => number,
  ) {}

  /** Counts the people a sent message went to. */
  public async noteWritten(addresses: ReadonlyArray<MailAddress>): Promise<void> {
    await this.note(addresses, writtenWeight);
  }

  /** Counts the people a message that arrived was from or to. */
  public async noteHeard(addresses: ReadonlyArray<MailAddress>): Promise<void> {
    await this.note(addresses, heardWeight);
  }

  /**
   * People whose address or name starts with what was typed, or has a word that does.
   * @param query What was typed.
   * @param excluded Addresses never to suggest (the user's own).
   * @param limit How many.
   * @returns Returns them, most used first.
   */
  public async suggest(
    query: string,
    excluded: ReadonlyArray<string>,
    limit: number,
  ): Promise<ReadonlyArray<MailAddress>> {
    const typed: string = query.trim().toLowerCase();
    if (typed === '') {
      return [];
    }
    const start: string = `${escapeLike(typed)}%`;
    const word: string = `% ${escapeLike(typed)}%`;
    const notIn: string =
      excluded.length === 0 ? '' : ` AND address NOT IN (${excluded.map((): string => '?').join(', ')})`;
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT address, name FROM mail_contacts
       WHERE (address LIKE ? ESCAPE '\\' OR lower(name) LIKE ? ESCAPE '\\' OR lower(name) LIKE ? ESCAPE '\\')${notIn}
       ORDER BY uses DESC, last_used_at DESC LIMIT ?`,
      [start, start, word, ...excluded.map((address: string): string => address.toLowerCase()), limit],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<MailAddress> => {
      const address: unknown = row['address'];
      const name: unknown = row['name'];
      return typeof address === 'string' && typeof name === 'string' ? [{ name, address }] : [];
    });
  }

  private async note(addresses: ReadonlyArray<MailAddress>, weight: number): Promise<void> {
    const at: number = this.now();
    const statements: ReadonlyArray<SqliteStatement> = addresses
      .filter((address: MailAddress): boolean => isEmailAddress(address.address))
      .map((address: MailAddress): SqliteStatement => ({
        // A name given later replaces one kept, unless it is empty.
        sql: `INSERT INTO mail_contacts (address, name, uses, last_used_at) VALUES (?, ?, ?, ?)
                ON CONFLICT (address) DO UPDATE SET uses = uses + excluded.uses,
                  last_used_at = MAX(last_used_at, excluded.last_used_at),
                  name = CASE WHEN excluded.name = '' THEN name ELSE excluded.name END`,
        parameters: [address.address.toLowerCase(), address.name.replace(/[\r\n<>",;]/g, '').slice(0, 200), weight, at],
      }));
    if (statements.length > 0) {
      await this.database.transaction(statements);
    }
  }
}
