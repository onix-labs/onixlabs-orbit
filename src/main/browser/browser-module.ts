import { app } from 'electron';

import type { FeatureContext } from '../app/feature-context';
import { FeatureModule } from '../app/feature-module';
import { BrowserHandlers } from '../ipc/handlers/browser-handlers';
import type { Migration } from '../storage/migration';
import { WebSessionKind } from '../web/web-session-kind';
import { BrowserSession } from './browser-session';
import { BrowserWindows } from './browser-windows';
import { composeClientHints } from './compose-client-hints';
import { composeUserAgent } from './compose-user-agent';
import { TabIdSource } from './tab-id-source';
import type { UserAgentParts } from './user-agent-parts';

const searchUrl: string = 'https://duckduckgo.com/?q=%s';

/**
 * The browser part: its session, its tabs and its messages.
 */
export class BrowserModule extends FeatureModule {
  public readonly name: string = 'browser';
  public readonly migrations: ReadonlyArray<Migration> = [];

  public async start(context: FeatureContext): Promise<void> {
    const identity: UserAgentParts = {
      chromiumVersion: process.versions.chrome,
      platform: process.platform,
      brandName: 'Orbit',
      brandVersion: app.getVersion(),
    };
    const browser: BrowserSession = new BrowserSession(
      composeUserAgent(identity),
      composeClientHints(identity),
      context.logger,
    );
    context.webSessions.register({ session: browser.session, kind: WebSessionKind.Browser, label: 'Browser' });
    new BrowserHandlers(
      new BrowserWindows(
        browser.session,
        new TabIdSource(),
        (): string => context.settings.settings.homePage,
        searchUrl,
        context.events,
        context.logger,
      ),
    ).register(context.ipc);
    await Promise.resolve();
  }
}
