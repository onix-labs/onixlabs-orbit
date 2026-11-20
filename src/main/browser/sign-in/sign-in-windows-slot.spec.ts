import { describe, expect, it } from 'vitest';

import { SignInWindowsSlot } from './sign-in-windows-slot';

describe('SignInWindowsSlot', (): void => {
  it('takes the browser’s sign-in windows once', (): void => {
    const slot: SignInWindowsSlot = new SignInWindowsSlot();
    slot.provide(new SignInWindowsSlot());
    expect((): void => {
      slot.provide(new SignInWindowsSlot());
    }).toThrow('already provided');
  });
});
