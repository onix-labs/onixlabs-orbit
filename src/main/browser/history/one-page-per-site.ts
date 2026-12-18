import type { VisitedPage } from './visited-page';

/** A site as the list counts it: its most visited page, and its visits across all its pages. */
interface SiteTally {
  readonly page: VisitedPage;
  visits: number;
  lastVisitedAt: number;
}

/**
 * The most visited sites, one page each: pages are grouped by their site (the host, with or
 * without "www."), sites ranked by their visits across all their pages, then by the latest visit,
 * and each shown by its own most visited page. Pages that aren't on a web host are left out.
 * @param pages Pages, most visited first, as the history keeps them.
 * @param limit How many sites to give.
 * @returns Returns each site's most visited page, the most visited site first.
 */
export function onePagePerSite(pages: ReadonlyArray<VisitedPage>, limit: number): ReadonlyArray<VisitedPage> {
  const sites: Map<string, SiteTally> = new Map<string, SiteTally>();
  for (const page of pages) {
    const site: string | undefined = siteOf(page.url);
    if (site === undefined) {
      continue;
    }
    const known: SiteTally | undefined = sites.get(site);
    if (known === undefined) {
      sites.set(site, { page, visits: page.visits, lastVisitedAt: page.lastVisitedAt });
    } else {
      known.visits += page.visits;
      known.lastVisitedAt = Math.max(known.lastVisitedAt, page.lastVisitedAt);
    }
  }
  return [...sites.values()]
    .sort(
      (first: SiteTally, second: SiteTally): number =>
        second.visits - first.visits || second.lastVisitedAt - first.lastVisitedAt,
    )
    .slice(0, limit)
    .map((site: SiteTally): VisitedPage => site.page);
}

function siteOf(url: string): string | undefined {
  if (!URL.canParse(url)) {
    return undefined;
  }
  const { protocol, hostname }: URL = new URL(url);
  if ((protocol !== 'https:' && protocol !== 'http:') || hostname === '') {
    return undefined;
  }
  return hostname.toLowerCase().replace(/^www\./, '');
}
