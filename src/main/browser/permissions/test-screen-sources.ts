import type { ScreenSource } from './screen-source';
import { ScreenSources } from './screen-sources';

/**
 * One made-up screen, offered instead of the real ones only to the end-to-end tests of an
 * unpackaged Orbit (`ORBIT_FAKE_SCREENS=1`): their virtual display can't be captured, and the tests
 * check that Orbit asks, not what a capture shows.
 */
export class TestScreenSources extends ScreenSources {
  public async list(): Promise<ReadonlyArray<ScreenSource>> {
    return Promise.resolve([{ id: 'screen:0:0', name: 'Test screen' }]);
  }
}
