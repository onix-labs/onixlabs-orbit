import { describe, expect, it } from 'vitest';

import { camelCaseKeys } from './camel-case-keys';

describe('camelCaseKeys', (): void => {
  it('renames snake_case keys', (): void => {
    expect(camelCaseKeys({ access_token: 'a', expires_in: 1, scope: 's' })).toEqual({
      accessToken: 'a',
      expiresIn: 1,
      scope: 's',
    });
  });

  it('leaves other values alone', (): void => {
    expect(camelCaseKeys('text')).toBe('text');
    expect(camelCaseKeys(null)).toBeNull();
  });
});
