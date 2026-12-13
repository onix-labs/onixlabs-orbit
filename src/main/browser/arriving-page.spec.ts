import { describe, expect, it } from 'vitest';

import { ArrivingPage } from './arriving-page';

const home: string = 'https://duckduckgo.com/';
const intranet: string = 'http://intranet.example/staff';

describe('ArrivingPage', (): void => {
  it('is where the page is going until it arrives', (): void => {
    const page: ArrivingPage = new ArrivingPage();
    expect(page.url).toBeUndefined();
    page.setOff(intranet);
    expect(page.url).toBe(intranet);
    page.settled(intranet);
    expect(page.url).toBeUndefined();
  });

  it('follows a redirect', (): void => {
    const page: ArrivingPage = new ArrivingPage();
    page.setOff('http://intranet.example/');
    page.setOff(intranet);
    page.settled(intranet);
    expect(page.url).toBeUndefined();
  });

  it('stays where the user is going when the page opened before arrives or fails late', (): void => {
    const page: ArrivingPage = new ArrivingPage();
    page.setOff(home);
    page.setOff(intranet);
    page.settled(home);
    expect(page.url).toBe(intranet);
  });

  it('ends once the page the user is going to fails', (): void => {
    const page: ArrivingPage = new ArrivingPage();
    page.setOff(home);
    page.setOff(intranet);
    page.settled(intranet);
    expect(page.url).toBeUndefined();
  });
});
