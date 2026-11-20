/**
 * The unread count a page shows in its title, as "(3) WhatsApp" or "Inbox (12) - Gmail" do; 0
 * when there is none. A count like "99+" is read as its number. Ported from Neo.
 * @param title The page's title.
 * @returns Returns the count.
 */
export function parseTitleCount(title: string): number {
  const match: RegExpExecArray | null = /\((\d{1,6})\+?\)/.exec(title);
  return match?.[1] === undefined ? 0 : Number.parseInt(match[1], 10);
}
