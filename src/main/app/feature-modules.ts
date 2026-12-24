import { AiModule } from '../ai/ai-module';
import { AppLinksSlot } from '../browser/app-links/app-links-slot';
import { BrowserModule } from '../browser/browser-module';
import { PagePromptsSlot } from '../browser/page-prompts/page-prompts-slot';
import { SignInWindowsSlot } from '../browser/sign-in/sign-in-windows-slot';
import { DockedAppPagesSlot } from '../browser/window/docked-app-pages-slot';
import { DockModule } from '../dock/dock-module';
import { DownloadsModule } from '../downloads/downloads-module';
import { NotesModule } from '../notes/notes-module';
import { TodosModule } from '../todos/todos-module';
import { CalendarModule } from '../calendar/calendar-module';
import type { FeatureModule } from './feature-module';
import { MailModule } from '../mail/mail-module';
import { NowPlaying } from '../media/now-playing';
import { UpdatesModule } from '../updates/updates-module';
import { WindowMenusSlot } from '../popups/window-menus-slot';

/**
 * Every part's module, in start order. Mail provides the account directory, so it starts before
 * calendar and to-dos; the AI engine starts last, once every part's actions are registered. The dock
 * is part of the browser and borrows its sign-in windows and its windows' pop-ups, and lends the
 * browser's windows the apps they show; both report the sound their pages play to `nowPlaying`.
 */
export function createFeatureModules(): ReadonlyArray<FeatureModule> {
  const signInWindows: SignInWindowsSlot = new SignInWindowsSlot();
  const windowMenus: WindowMenusSlot = new WindowMenusSlot();
  const dockedPages: DockedAppPagesSlot = new DockedAppPagesSlot();
  const appLinks: AppLinksSlot = new AppLinksSlot();
  const prompts: PagePromptsSlot = new PagePromptsSlot();
  const nowPlaying: NowPlaying = new NowPlaying();
  return [
    new BrowserModule(signInWindows, windowMenus, dockedPages, appLinks, prompts, nowPlaying),
    new DockModule(signInWindows, windowMenus, dockedPages, { appLinks, prompts }, nowPlaying),
    new DownloadsModule(),
    new MailModule(),
    new CalendarModule(),
    new TodosModule(),
    new NotesModule(),
    new UpdatesModule(),
    new AiModule(),
  ];
}
