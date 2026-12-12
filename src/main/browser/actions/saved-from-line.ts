import { escapeMarkdownText } from './escape-markdown-text';

const longestShownAddress: number = 80;

/**
 * The line a saved page's note starts with: where it came from and when, so the note still says
 * so when the page has changed or gone. `Saved from [example.com/news/comets](<…>) on 12 December 2026.`
 * @param url The page's address.
 * @param savedAt When it was saved.
 * @returns Returns the Markdown line.
 */
export function savedFromLine(url: string, savedAt: Date): string {
  let shown: string = url;
  try {
    const parsed: URL = new URL(url);
    shown = `${parsed.host}${parsed.pathname === '/' ? '' : parsed.pathname}`;
  } catch {
    shown = url;
  }
  if (shown.length > longestShownAddress) {
    shown = `${shown.slice(0, longestShownAddress - 1)}…`;
  }
  // Within <…> an address may hold anything but angle brackets and line breaks.
  const target: string = url.replace(/[<>\s]/g, (character: string): string => encodeURIComponent(character));
  const date: string = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    savedAt,
  );
  return `*Saved from [${escapeMarkdownText(shown)}](<${target}>) on ${date}.*`;
}
