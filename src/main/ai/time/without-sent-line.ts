const sentLineShape: RegExp = /^\[Sent [^\]\n]*\]\n/;

/**
 * A user's message without the `sentLine` the agent loop puts before it, for the echo provider,
 * which repeats only what the user wrote.
 * @param text The message as the model reads it.
 * @returns Returns the message as the user wrote it.
 */
export function withoutSentLine(text: string): string {
  return text.replace(sentLineShape, '');
}
