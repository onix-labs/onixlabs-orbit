/**
 * A row of `mail_accounts`, read with camelCase column aliases and checked.
 */
export interface AccountRow {
  readonly id: string;
  readonly provider: string;
  readonly email: string;
  readonly displayName: string;
  readonly capabilities: string;
  readonly needsSignIn: number;
}
