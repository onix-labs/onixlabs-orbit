import { describe, expect, it } from 'vitest';

import { CategoryListOutcome } from './category-list-outcome';
import { isCategoryRefreshDue } from './is-category-refresh-due';
import type { StoredCategoryList } from './stored-category-list';

const hour: number = 60 * 60_000;
const listed: StoredCategoryList = {
  outcome: CategoryListOutcome.Listed,
  categories: [{ name: 'Work', preset: 'preset7' }],
  fetchedAt: 0,
};
const none: ReadonlySet<string> = new Set<string>();

describe('isCategoryRefreshDue', (): void => {
  it('asks when no list was kept', (): void => {
    expect(isCategoryRefreshDue(undefined, none, 0)).toBe(true);
  });

  it('does not ask again the same day', (): void => {
    expect(isCategoryRefreshDue(listed, new Set<string>(['work']), 23 * hour)).toBe(false);
  });

  it('asks again after a day', (): void => {
    expect(isCategoryRefreshDue(listed, none, 24 * hour)).toBe(true);
  });

  it('asks again after an hour for a category the list lacks', (): void => {
    expect(isCategoryRefreshDue(listed, new Set<string>(['travel']), hour / 2)).toBe(false);
    expect(isCategoryRefreshDue(listed, new Set<string>(['travel']), hour)).toBe(true);
  });

  it('checks an account without the permission every time, as that costs no request', (): void => {
    expect(isCategoryRefreshDue({ ...listed, outcome: CategoryListOutcome.NotGranted, categories: [] }, none, 1)).toBe(
      true,
    );
  });

  it('waits a day after a refusal, whatever categories appear', (): void => {
    const refused: StoredCategoryList = { ...listed, outcome: CategoryListOutcome.Refused, categories: [] };

    expect(isCategoryRefreshDue(refused, new Set<string>(['travel']), 2 * hour)).toBe(false);
  });
});
