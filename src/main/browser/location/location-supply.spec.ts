import { describe, expect, it } from 'vitest';

import { FixedLocationProvider, type Position, UnavailableLocationProvider } from './location-provider';
import { LocationNotices, LocationOverride, LocationSupply } from './location-supply';

class RecordingOverride extends LocationOverride {
  public readonly applied: Array<string> = [];
  public works: boolean = true;

  public async apply(contentsId: number, position: Position): Promise<boolean> {
    this.applied.push(`${String(contentsId)} ${String(position.latitude)},${String(position.longitude)}`);
    return Promise.resolve(this.works);
  }
}

class RecordingNotices extends LocationNotices {
  public readonly told: Array<string> = [];

  public async explain(contentsId: number): Promise<void> {
    this.told.push(`explain ${String(contentsId)}`);
    await Promise.resolve();
  }

  public async refused(contentsId: number, reason: string): Promise<void> {
    this.told.push(`refused ${String(contentsId)}: ${reason}`);
    await Promise.resolve();
  }
}

const london: Position = { latitude: 51.5, longitude: -0.12, accuracy: 35 };

describe('LocationSupply', (): void => {
  it('explains once that macOS asks too, then hands the page the Mac’s location', async (): Promise<void> => {
    let explained: boolean = false;
    const override: RecordingOverride = new RecordingOverride();
    const notices: RecordingNotices = new RecordingNotices();
    const supply: LocationSupply = new LocationSupply(
      new FixedLocationProvider(london),
      override,
      notices,
      (): boolean => explained,
      async (): Promise<void> => {
        explained = true;
        await Promise.resolve();
      },
    );
    expect(await supply.supply(7)).toBe(true);
    expect(await supply.supply(7)).toBe(true);
    expect(notices.told).toEqual(['explain 7']);
    expect(override.applied).toEqual(['7 51.5,-0.12', '7 51.5,-0.12']);
  });

  it('refuses the page cleanly, saying why, when there is no location', async (): Promise<void> => {
    const override: RecordingOverride = new RecordingOverride();
    const notices: RecordingNotices = new RecordingNotices();
    const supply: LocationSupply = new LocationSupply(
      new UnavailableLocationProvider('Location needs a Mac.'),
      override,
      notices,
      (): boolean => true,
      async (): Promise<void> => Promise.resolve(),
    );
    expect(await supply.supply(3)).toBe(false);
    expect(override.applied).toEqual([]);
    expect(notices.told).toEqual(['refused 3: Location needs a Mac.']);
  });

  it('refuses when the page couldn’t be given it', async (): Promise<void> => {
    const override: RecordingOverride = new RecordingOverride();
    override.works = false;
    const notices: RecordingNotices = new RecordingNotices();
    const supply: LocationSupply = new LocationSupply(
      new FixedLocationProvider(london),
      override,
      notices,
      (): boolean => true,
      async (): Promise<void> => Promise.resolve(),
    );
    expect(await supply.supply(3)).toBe(false);
    expect(notices.told[0]).toMatch(/^refused 3/);
  });
});
