import { describe, expect, it } from 'vitest';

import { outlookCategoryColor } from './outlook-category-color';

describe('outlookCategoryColor', (): void => {
  it('gives each of Outlook’s 25 colours a shade of its own', (): void => {
    const colors: ReadonlyArray<string | undefined> = Array.from(
      { length: 25 },
      (_: unknown, index: number): string | undefined => outlookCategoryColor(`preset${String(index)}`),
    );

    expect(
      colors.every((color: string | undefined): boolean => color !== undefined && /^#[0-9a-f]{6}$/.test(color)),
    ).toBe(true);
    expect(new Set<string | undefined>(colors).size).toBe(25);
  });

  it('draws red as red and dark blue as blue', (): void => {
    expect(outlookCategoryColor('preset0')).toBe('#e5484d');
    expect(outlookCategoryColor('Preset22')).toBe('#2a5aa8');
  });

  it('leaves a category without a colour, or with one Orbit doesn’t know, to the calendar’s', (): void => {
    expect(outlookCategoryColor('none')).toBeUndefined();
    expect(outlookCategoryColor('preset25')).toBeUndefined();
  });
});
