import type { IconCandidate } from './icon-candidate';

/** The icons a docked app's page names in its `<link>` elements, checked. */
export interface DeclaredIcons {
  /** The page they were read from. */
  readonly pageUrl: string;
  readonly candidates: ReadonlyArray<IconCandidate>;
  /** The page's web app manifest, if it names one at an `https:` address. */
  readonly manifestUrl: string | undefined;
  /** The page names an `apple-touch-icon`, so guessing `/apple-touch-icon.png` is pointless. */
  readonly hasAppleTouchIcon: boolean;
}
