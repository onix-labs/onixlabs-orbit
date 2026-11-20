import { redactSecrets } from '@shared/redaction/redact-secrets';

const secretKey: RegExp = /pass(word)?|secret|token|api[-_]?key|authori[sz]ation|cookie|credential/i;
const limit: number = 500;

/**
 * Shortens an action's input for the activity log, hiding anything that looks like a secret: values
 * under names such as `password` or `apiKey`, and text shaped like a key or token.
 * @param input The input.
 * @returns Returns at most 500 characters of redacted JSON.
 */
export function summariseInput(input: unknown): string {
  let json: string;
  try {
    json =
      input === undefined
        ? ''
        : JSON.stringify(input, (key: string, value: unknown): unknown =>
            key !== '' && secretKey.test(key) ? '[redacted]' : value,
          );
  } catch {
    json = '[input that could not be written down]';
  }
  const redacted: string = redactSecrets(json);
  return redacted.length > limit ? `${redacted.slice(0, limit - 1)}…` : redacted;
}
