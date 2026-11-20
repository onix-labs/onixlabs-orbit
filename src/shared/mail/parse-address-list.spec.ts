import { describe, expect, it } from 'vitest';

import { parseAddressList } from './parse-address-list';

describe('parseAddressList', (): void => {
  it('reads plain and named addresses', (): void => {
    expect(parseAddressList('ada@example.com; "Grace Hopper" <grace@example.com>, ')).toEqual([
      { name: '', address: 'ada@example.com' },
      { name: 'Grace Hopper', address: 'grace@example.com' },
    ]);
  });
});
