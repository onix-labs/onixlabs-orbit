import { OrbitPartName } from '@shared/actions/orbit-part-name';

// Each part's route is named as the part is.
const partsByPath: ReadonlyMap<string, OrbitPartName> = new Map<string, OrbitPartName>(
  Object.values(OrbitPartName).map((part: OrbitPartName): [string, OrbitPartName] => [part, part]),
);

/**
 * The part a route shows, whose agent the assistant's panel opens on when it is opened from the
 * menu rather than a part's Ask button.
 * @param url The router's address, such as `/mail?compose=new`.
 * @returns Returns the part, or `undefined` for a page that isn't one (Settings, the assistant).
 */
export function partOfUrl(url: string): OrbitPartName | undefined {
  const first: string = url.split(/[/?#]/).find((segment: string): boolean => segment !== '') ?? '';
  return partsByPath.get(first);
}
