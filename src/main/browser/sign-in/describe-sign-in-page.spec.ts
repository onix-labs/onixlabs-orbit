import { describe, expect, it } from 'vitest';

import { describeSignInPage } from './describe-sign-in-page';

describe('describeSignInPage', (): void => {
  it('shows the origin and a padlock for a secure sign-in page', (): void => {
    expect(describeSignInPage('https://accounts.google.com/signin?x=1', 'Sign in', false)).toEqual({
      url: 'https://accounts.google.com/signin?x=1',
      origin: 'https://accounts.google.com',
      isSecure: true,
      title: 'Sign in',
      isLoading: false,
    });
  });

  it('does not show a padlock for an insecure page', (): void => {
    expect(describeSignInPage('http://login.example/', '', true).isSecure).toBe(false);
  });
});
