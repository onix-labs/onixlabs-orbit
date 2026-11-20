/**
 * The input of `mail.search-mail`.
 */
export interface SearchMailActionInput {
  readonly query: string;
  readonly accountId?: string | undefined;
  readonly limit: number;
}
