/**
 * The input of `mail.suggest-addresses`: what was typed, and how many to answer.
 */
export interface SuggestAddressesActionInput {
  readonly query: string;
  readonly limit: number;
}
