import { describe, expect, it } from 'vitest';

import { laterChoices } from './later-choices';

describe('laterChoices', (): void => {
  it('offers only times still ahead, Monday being the next one', (): void => {
    const evening: Date = new Date(2026, 10, 20, 19, 0);
    const labels: ReadonlyArray<string> = laterChoices(evening).map(
      (choice: { readonly label: string }): string => choice.label,
    );
    expect(labels).not.toContain('Later today, 6 pm');
    expect(labels).toContain('Tomorrow morning, 8 am');
    const monday: string | undefined = laterChoices(evening).find((choice: { readonly label: string }): boolean =>
      choice.label.startsWith('Monday'),
    )?.at;
    expect(new Date(monday ?? '').getDay()).toBe(1);
  });
});
