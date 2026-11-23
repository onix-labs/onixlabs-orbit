import type { QuotedText } from './quoted-text';

/** "On Tue, 3 Nov 2026 at 09:00, Sam <sam@example.com> wrote:", the line that starts a quote. */
const attribution: RegExp = /^(On .+ wrote:|-{2,} ?Original Message ?-{2,}|From: .+)$/;

/**
 * Splits a plain-text message where the quoted earlier messages begin: at a "… wrote:" (or
 * Outlook's "Original Message") line followed by quoted lines, or at the first run of `>` lines that
 * goes on to the end. Text after the quote that isn't quoted keeps the message whole.
 * @param text The message.
 * @returns Returns what the sender wrote, and the quote.
 */
export function splitQuotedText(text: string): QuotedText {
  const lines: ReadonlyArray<string> = text.split('\n');
  for (let index: number = 0; index < lines.length; index++) {
    const line: string = (lines[index] ?? '').trim();
    const rest: ReadonlyArray<string> = lines.slice(index + 1).filter((other: string): boolean => other.trim() !== '');
    const isQuoteStart: boolean =
      (attribution.test(line) && rest.length > 0) ||
      (line.startsWith('>') && rest.every((other: string): boolean => other.trim().startsWith('>')));
    const before: string = lines.slice(0, index).join('\n').trimEnd();
    if (isQuoteStart && before.trim() !== '') {
      return { main: before, quoted: lines.slice(index).join('\n') };
    }
  }
  return { main: text, quoted: '' };
}
