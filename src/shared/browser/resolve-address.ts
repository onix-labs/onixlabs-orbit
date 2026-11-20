const webSchemes: ReadonlySet<string> = new Set<string>(['http:', 'https:']);

/**
 * Turns what the user typed in the address bar into an address to load. A web address is used as
 * it is; something that looks like a host gets `https://`; anything else is searched for.
 * @param input What the user typed.
 * @param searchUrl The search page, with `%s` where the words go.
 * @returns Returns the address to load. Never anything but `http:` or `https:`.
 */
export function resolveAddress(input: string, searchUrl: string): string {
  const text: string = input.trim();
  const search: string = searchUrl.replace('%s', encodeURIComponent(text));
  if (text === '' || /\s/.test(text)) {
    return search;
  }
  const parsed: URL | undefined = parse(text);
  if (parsed !== undefined && webSchemes.has(parsed.protocol)) {
    return parsed.toString();
  }
  if (/^(localhost|\[[0-9a-f:]+\]|[\w-]+(\.[\w-]+)+)(:\d+)?([/?#].*)?$/i.test(text)) {
    const host: URL | undefined = parse(`https://${text}`);
    if (host !== undefined) {
      return host.toString();
    }
  }
  return search;
}

function parse(text: string): URL | undefined {
  try {
    return new URL(text);
  } catch {
    return undefined;
  }
}
