import * as z from 'zod';

import type { IconCandidate } from './icon-candidate';
import { toIconCandidate } from './to-icon-candidate';

/** More than any real manifest lists; the rest are not read. */
const maximumIcons: number = 32;

const manifestSchema: z.ZodType<{ readonly icons: ReadonlyArray<unknown> }> = z.object({
  icons: z.array(z.unknown()),
});

const manifestIconSchema: z.ZodType<ManifestIcon> = z.object({
  src: z.string().max(2048),
  sizes: z.string().max(400).optional(),
  type: z.string().max(200).optional(),
  purpose: z.string().max(200).optional(),
});

interface ManifestIcon {
  readonly src: string;
  readonly sizes?: string | undefined;
  readonly type?: string | undefined;
  readonly purpose?: string | undefined;
}

/**
 * Reads the icons a site's web app manifest lists. Each `src` is relative to the manifest, and is
 * checked as the page's own icons are. An icon whose `purpose` includes `any` (or names none) is an
 * ordinary icon; one only `maskable` is kept but marked, as its wide margin makes it look small; one
 * only for other purposes (`monochrome`) is left out. A manifest that cannot be fetched or read
 * gives no icons.
 * @param manifestUrl The manifest's address, already checked.
 * @param siteUrl The docked page that named it.
 * @param fetchManifest Downloads the manifest's text, or gives `undefined` when it can't.
 * @returns Returns the icons.
 */
export async function readManifestIcons(
  manifestUrl: string,
  siteUrl: string,
  fetchManifest: (url: string) => Promise<string | undefined>,
): Promise<ReadonlyArray<IconCandidate>> {
  const text: string | undefined = await fetchManifest(manifestUrl).catch((): undefined => undefined);
  if (text === undefined) {
    return [];
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return [];
  }
  const manifest: z.ZodSafeParseResult<{ readonly icons: ReadonlyArray<unknown> }> = manifestSchema.safeParse(json);
  if (!manifest.success) {
    return [];
  }
  const candidates: Array<IconCandidate> = [];
  for (const entry of manifest.data.icons.slice(0, maximumIcons)) {
    const icon: z.ZodSafeParseResult<ManifestIcon> = manifestIconSchema.safeParse(entry);
    if (!icon.success) {
      continue;
    }
    const purposes: ReadonlyArray<string> = (icon.data.purpose ?? '').toLowerCase().trim().split(/\s+/);
    const isOrdinary: boolean =
      purposes.includes('any') || purposes.every((purpose: string): boolean => purpose === '');
    if (!isOrdinary && !purposes.includes('maskable')) {
      continue;
    }
    const candidate: IconCandidate | undefined = toIconCandidate(
      { address: icon.data.src, sizes: icon.data.sizes, type: icon.data.type, isMaskable: !isOrdinary },
      manifestUrl,
      siteUrl,
    );
    if (candidate !== undefined && (candidate.sizes.length > 0 || candidate.isScalable)) {
      candidates.push(candidate);
    }
  }
  return candidates;
}
