import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { describe, expect, it } from 'vitest';

import { partOfUrl } from './part-of-url';

describe('partOfUrl', (): void => {
  it('reads the part from the address', (): void => {
    expect(partOfUrl('/mail?compose=new')).toBe(OrbitPartName.Mail);
    expect(partOfUrl('/notes/abc')).toBe(OrbitPartName.Notes);
    expect(partOfUrl('/todos#today')).toBe(OrbitPartName.Todos);
  });

  it('names no part for pages that are not one', (): void => {
    expect(partOfUrl('/settings')).toBeUndefined();
    expect(partOfUrl('/assistant?agent=mail')).toBeUndefined();
    expect(partOfUrl('/')).toBeUndefined();
  });
});
