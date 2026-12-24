import { UpdateStage } from '@shared/updates/update-stage';
import type { UpdateStatus } from '@shared/updates/update-status';
import { beforeEach, describe, expect, it } from 'vitest';

import { createSilentLogger } from '../testing/create-silent-logger';
import { AppUpdater } from './app-updater';
import { UpdateAlerts } from './update-alerts';
import { UpdateRefusedError } from './update-refused-error';
import type { UpdateRelease } from './update-release';
import { UpdateService } from './update-service';
import { UpdateSource } from './update-source';
import { UpdateSupport } from './update-support';
import { UpdateSupportCheck } from './update-support-check';

const hour: number = 60 * 60 * 1000;

class FakeSupport extends UpdateSupportCheck {
  public support: UpdateSupport = UpdateSupport.Supported;

  public async check(): Promise<UpdateSupport> {
    return Promise.resolve(this.support);
  }
}

class FakeSource extends UpdateSource {
  public version: string | undefined = '0.2.0';
  public isOffline: boolean = false;
  public asked: number = 0;

  public async newest(): Promise<UpdateRelease | undefined> {
    this.asked += 1;
    if (this.isOffline) {
      return Promise.reject(new Error('offline'));
    }
    return Promise.resolve(
      this.version === undefined ? undefined : { version: this.version, feedUrl: `feed:${this.version}` },
    );
  }
}

class FakeUpdater extends AppUpdater {
  public readonly downloads: Array<string> = [];
  public failure: Error | undefined = undefined;

  public async download(feedUrl: string): Promise<void> {
    this.downloads.push(feedUrl);
    return this.failure === undefined ? Promise.resolve() : Promise.reject(this.failure);
  }

  public restart(): void {
    throw new Error('Only the last step of quitting restarts.');
  }
}

class RecordingAlerts extends UpdateAlerts {
  public readonly shown: Array<string> = [];
  public readonly offered: Array<string> = [];

  public available(version: string): void {
    this.offered.push(version);
  }

  public ready(version: string): void {
    this.shown.push(version);
  }
}

describe('UpdateService', (): void => {
  let support: FakeSupport;
  let source: FakeSource;
  let updater: FakeUpdater;
  let alerts: RecordingAlerts;
  let restarts: number;
  let time: number;
  let stages: Array<UpdateStage>;
  let service: UpdateService;

  beforeEach((): void => {
    support = new FakeSupport();
    source = new FakeSource();
    updater = new FakeUpdater();
    alerts = new RecordingAlerts();
    restarts = 0;
    time = Date.UTC(2026, 11, 24);
    stages = [];
    service = new UpdateService(
      '0.1.0',
      support,
      source,
      updater,
      alerts,
      (): void => {
        restarts += 1;
      },
      createSilentLogger(),
      (): Date => new Date(time),
    );
    service.onChanged((status: UpdateStatus): void => {
      stages.push(status.stage);
    });
  });

  async function settle(): Promise<void> {
    await new Promise<void>((resolve: () => void): void => {
      setImmediate(resolve);
    });
  }

  it('downloads a newer version by itself, says so once, and never restarts unasked', async (): Promise<void> => {
    await service.checkIfDue();
    await settle();
    expect(stages).toEqual([UpdateStage.Checking, UpdateStage.Downloading, UpdateStage.Ready]);
    expect(updater.downloads).toEqual(['feed:0.2.0']);
    expect(alerts.shown).toEqual(['0.2.0']);
    expect(restarts).toBe(0);
    time += 24 * hour;
    await service.checkIfDue();
    await settle();
    expect(updater.downloads).toHaveLength(1);
    expect(alerts.shown).toHaveLength(1);
  });

  it('restarts only once an update is ready', async (): Promise<void> => {
    expect(service.restart()).toBe(false);
    expect(restarts).toBe(0);
    await service.check(true);
    await settle();
    expect(alerts.shown).toEqual([]);
    expect(service.restart()).toBe(true);
    expect(restarts).toBe(1);
  });

  it.each(['0.1.0', '0.0.9', undefined])('downloads nothing when the newest is %s', async (version?: string) => {
    source.version = version;
    await expect(service.check(true)).resolves.toMatchObject({ stage: UpdateStage.UpToDate });
    expect(updater.downloads).toEqual([]);
  });

  it.each([UpdateSupport.NotARelease, UpdateSupport.TestVersion, UpdateSupport.ReadOnly])(
    'asks for nothing in a copy that is %s, and says why',
    async (found: UpdateSupport): Promise<void> => {
      support.support = found;
      const status: UpdateStatus = await service.check(true);
      expect(status.stage).toBe(UpdateStage.Unavailable);
      expect(status.problem).toContain('can’t update itself');
      expect(source.asked).toBe(0);
      expect(updater.downloads).toEqual([]);
    },
  );

  it('looks again only after some hours', async (): Promise<void> => {
    source.version = '0.1.0';
    await service.checkIfDue();
    time += hour;
    await service.checkIfDue();
    expect(source.asked).toBe(1);
    time += 5 * hour;
    await service.checkIfDue();
    expect(source.asked).toBe(2);
  });

  it('does not download a refused version over and over, but tries again when asked', async (): Promise<void> => {
    updater.failure = new UpdateRefusedError();
    await service.checkIfDue();
    await settle();
    expect(service.status).toMatchObject({ stage: UpdateStage.Failed, version: '0.2.0' });
    expect(service.restart()).toBe(false);
    time += 6 * hour;
    await service.checkIfDue();
    await settle();
    expect(service.status).toMatchObject({ stage: UpdateStage.Failed, version: '0.2.0' });
    expect(updater.downloads).toHaveLength(1);
    updater.failure = undefined;
    await service.check(true);
    await settle();
    expect(service.status.stage).toBe(UpdateStage.Ready);
  });

  it('tries again after a dropped download, but not for ever', async (): Promise<void> => {
    updater.failure = new Error('The network connection was lost.');
    for (let look: number = 0; look < 5; look += 1) {
      await service.checkIfDue();
      await settle();
      time += 6 * hour;
    }
    expect(updater.downloads).toHaveLength(3);
    expect(service.status.stage).toBe(UpdateStage.Failed);
  });

  it('never brings up a password prompt unasked: says once that a version is out', async (): Promise<void> => {
    support.support = UpdateSupport.NeedsPassword;
    for (let look: number = 0; look < 2; look += 1) {
      await service.checkIfDue();
      await settle();
      time += 6 * hour;
    }
    expect(service.status).toMatchObject({ stage: UpdateStage.Available, version: '0.2.0' });
    expect(updater.downloads).toEqual([]);
    expect(alerts.offered).toEqual(['0.2.0']);
    await service.check(true);
    await settle();
    expect(service.status.stage).toBe(UpdateStage.Ready);
  });

  it('heeds the user asking while it is already looking by itself', async (): Promise<void> => {
    support.support = UpdateSupport.NeedsPassword;
    await Promise.all([service.check(false), service.check(true)]);
    await settle();
    expect(source.asked).toBe(1);
    expect(updater.downloads).toHaveLength(1);
    expect(alerts.offered).toEqual([]);
  });

  it('moves on to a later version after one was refused', async (): Promise<void> => {
    updater.failure = new UpdateRefusedError();
    await service.checkIfDue();
    await settle();
    updater.failure = undefined;
    source.version = '0.2.1';
    time += 6 * hour;
    await service.checkIfDue();
    await settle();
    expect(service.status).toMatchObject({ stage: UpdateStage.Ready, version: '0.2.1' });
  });

  it('says so when it can’t find out, and shares one look between askers', async (): Promise<void> => {
    source.isOffline = true;
    const [first, second]: ReadonlyArray<UpdateStatus> = await Promise.all([service.check(false), service.check(true)]);
    expect(first).toMatchObject({ stage: UpdateStage.Failed });
    expect(second).toEqual(first);
    expect(source.asked).toBe(1);
  });
});
