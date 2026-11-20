import { redactSecrets } from '@shared/redaction/redact-secrets';
import { z, type ZodSafeParseResult, type ZodType } from 'zod';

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
 * show, but they are shortened and have anything that looks like a secret hidden.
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
  let detail: string = text;
  try {
    const parsed: ZodSafeParseResult<ProviderErrorBody> = errorBodySchema.safeParse(JSON.parse(text));
    if (parsed.success) {
      const error: string | ProviderErrorDetail | undefined = parsed.data.error;
      detail = (typeof error === 'string' ? error : error?.message) ?? parsed.data.message ?? text;
    }
  } catch {
    detail = text;
  }
  const line: string = detail.replace(/\s+/g, ' ').trim().slice(0, 300);
  return redactSecrets(`The service answered ${String(response.status)}${line === '' ? '.' : `: ${line}`}`);
}
