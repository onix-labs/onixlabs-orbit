import type { FilterListSource } from './filter-list-source';

/**
 * The lists Orbit blocks with: EasyList (ads) and EasyPrivacy (trackers), both under CC BY-SA
 * (see `lists/NOTICE.txt`). A copy of each ships with Orbit; newer ones are fetched while it runs.
 */
export const filterListSources: ReadonlyArray<FilterListSource> = [
  { name: 'easylist', url: 'https://easylist.to/easylist/easylist.txt', title: 'EasyList' },
  { name: 'easyprivacy', url: 'https://easylist.to/easylist/easyprivacy.txt', title: 'EasyPrivacy' },
];
