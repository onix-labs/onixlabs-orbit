import { redactSecrets } from '@shared/redaction/redact-secrets';
import * as z from 'zod';
import type { ZodSafeParseResult, ZodType } from 'zod';

interface ProviderErrorDetail {
  readonly message: string;
}

interface ProviderErrorBody {
  readonly error?: string | ProviderErrorDetail | undefined;
  readonly message?: string | undefined;
}

const errorBodySchema: ZodType<ProviderErrorBody> = z.looseObject({
  error: z.union([z.string(), z.looseObject({ message: z.string() })]).optional(),
  message: z.string().optional(),
});

/**
 * Reads what went wrong from a failed response, in one short line safe to show the user. The
 * providers' own messages ("invalid x-api-key", "model not found") are the most useful thing to
 * show, but they are shortened and have anything that looks like a secret hidden. A body that
 * isn't a provider's error is never shown.
 * @param response The failed response.
 * @returns Returns the message.
 */
export async function readErrorMessage(response: Response): Promise<string> {
  let text: string = '';
  try {
    text = (await response.text()).slice(0, 4000);
  } catch {
    text = '';
  }
  // Only a provider's own error message is shown; any other body (a web page, some server's
  // answer) is left out, so a connection pointed at another server can't be used to read it.
  let detail: string = '';
  try {
    const parsed: ZodSafeParseResult<ProviderErrorBody> = errorBodySchema.safeParse(JSON.parse(text));
    if (parsed.success) {
      const error: string | ProviderErrorDetail | undefined = parsed.data.error;
      detail = (typeof error === 'string' ? error : error?.message) ?? parsed.data.message ?? '';
    }
  } catch {
    detail = '';
  }
  const line: string = detail.replace(/\s+/g, ' ').trim().slice(0, 300);
  return redactSecrets(`The service answered ${String(response.status)}${line === '' ? '.' : `: ${line}`}`);
}
