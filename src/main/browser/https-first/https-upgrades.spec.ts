import { describe, expect, it } from 'vitest';

import { HttpsUpgrades } from './https-upgrades';

describe('HttpsUpgrades', (): void => {
  it('tries a plain address securely first', (): void => {
    expect(new HttpsUpgrades().upgrade('http://news.example/a?b=1')).toBe('https://news.example/a?b=1');
    expect(new HttpsUpgrades().upgrade('http://news.example:80/')).toBe('https://news.example/');
  });

  it('leaves secure addresses and this computer’s own alone', (): void => {
    const upgrades: HttpsUpgrades = new HttpsUpgrades();
    for (const url of [
      'https://news.example/',
      'http://localhost:4200/',
      'http://127.0.0.1:8080/',
      'http://[::1]/',
      'http://printer.local/',
      'http://router/',
      'http://192.168.1.1/',
    ]) {
      expect(upgrades.upgrade(url)).toBeUndefined();
    }
  });

  it('says which plain address a failed secure try was for, once', (): void => {
    const upgrades: HttpsUpgrades = new HttpsUpgrades();
    upgrades.upgrade('http://old.example/page');
    expect(upgrades.failedUpgrade('https://old.example/page')).toBe('http://old.example/page');
    expect(upgrades.failedUpgrade('https://old.example/page')).toBeUndefined();
    expect(upgrades.failedUpgrade('https://never.example/')).toBeUndefined();
  });

  it('lets a site the user carried on to load plainly from then on', (): void => {
    const upgrades: HttpsUpgrades = new HttpsUpgrades();
    upgrades.allowPlain('http://old.example/page');
    expect(upgrades.upgrade('http://old.example/other')).toBeUndefined();
    expect(upgrades.upgrade('http://other.example/')).toBe('https://other.example/');
  });

  it('doesn’t loop when a site’s secure address sends the tab back to its plain one', (): void => {
    let time: number = 0;
    const upgrades: HttpsUpgrades = new HttpsUpgrades((): number => time);
    expect(upgrades.upgrade('http://loop.example/')).toBe('https://loop.example/');
    expect(upgrades.upgrade('http://loop.example/')).toBeUndefined();
    time = 60_000;
    expect(upgrades.upgrade('http://loop.example/')).toBe('https://loop.example/');
  });
});
