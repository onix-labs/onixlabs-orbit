import { MenuCommand } from '@shared/menus/menu-command';
import { app } from 'electron';

import { FeatureModule } from '../app/feature-module';
import type { FeatureContext } from '../app/feature-context';
import { ElectronMenuCommandSender } from '../menus/electron-menu-command-sender';
import type { Migration } from '../storage/migration';
import type { AppUpdater } from './app-updater';
import { ElectronAppUpdater } from './electron-app-updater';
import { ElectronUpdateAlerts } from './electron-update-alerts';
import { GitHubUpdateSource } from './github-update-source';
import { MacUpdateSupportCheck } from './mac-update-support-check';
import { UpdateHandlers } from './update-handlers';
import { UpdateService } from './update-service';

/** How long after start the first look waits, so start-up isn't slowed. */
const firstCheckAfter: number = 60 * 1000;
/** How often Orbit looks whether a check is due; the service decides. */
const tickEvery: number = 30 * 60 * 1000;

/**
 * Orbit's updates of itself: looks soon after start and every few hours, unless the user turned that
 * off, and answers Settings › General.
 */
export class UpdatesModule extends FeatureModule {
  public readonly name: string = 'updates';
  public readonly migrations: ReadonlyArray<Migration> = [];
  private timers: Array<ReturnType<typeof setTimeout>> = [];

  public async start(context: FeatureContext): Promise<void> {
    const sender: ElectronMenuCommandSender = new ElectronMenuCommandSender(
      context.windows,
      context.events,
      context.logger,
    );
    const updater: AppUpdater = new ElectronAppUpdater(context.logger);
    const service: UpdateService = new UpdateService(
      context.appInfo.version,
      new MacUpdateSupportCheck(),
      new GitHubUpdateSource(),
      updater,
      new ElectronUpdateAlerts((): void => {
        void sender.send(MenuCommand.ShowUpdate);
      }),
      (): void => {
        // The usual way out, so everything is saved and the tabs come back; the update is its last step.
        context.quitEnding.use((): void => {
          updater.restart();
        });
        app.quit();
      },
      context.logger,
      (): Date => new Date(),
    );
    new UpdateHandlers(service, context.events).register(context.ipc);
    const checkIfDue: () => void = (): void => {
      if (context.settings.settings.updatesAutomatically) {
        void service.checkIfDue();
      }
    };
    this.timers = [setTimeout(checkIfDue, firstCheckAfter), setInterval(checkIfDue, tickEvery)];
    for (const timer of this.timers) {
      timer.unref();
    }
    await Promise.resolve();
  }

  public override async stop(): Promise<void> {
    for (const timer of this.timers) {
      clearTimeout(timer);
    }
    this.timers = [];
    await Promise.resolve();
  }
}
