/**
 * A plain-text message split where the earlier messages it quotes begin.
 */
export interface QuotedText {
  readonly main: string;
  /** The quoted part, from its "On … wrote:" line; empty when nothing is quoted. */
  readonly quoted: string;
}
