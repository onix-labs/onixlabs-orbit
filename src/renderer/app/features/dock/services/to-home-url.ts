import { dockHomeUrlSchema } from '@shared/dock/dock-home-url-schema';

/**
 * Reads what the user typed as an app's address, adding `https://` when they left it out.
 * @param input What was typed, such as `notion.so`.
 * @returns Returns the address, or `undefined` when it is not a web page.
 */
export function toHomeUrl(input: string): string | undefined {
  const trimmed: string = input.trim();
  if (trimmed === '' || /\s/.test(trimmed)) {
    return undefined;
  }
  const candidate: string = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url: string = new URL(candidate).toString();
    return dockHomeUrlSchema.safeParse(url).success && new URL(url).hostname.includes('.') ? url : undefined;
  } catch {
    return undefined;
  }
}
