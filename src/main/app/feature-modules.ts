import { AiModule } from '../ai/ai-module';
import { BrowserModule } from '../browser/browser-module';
import { SignInWindowsSlot } from '../browser/sign-in/sign-in-windows-slot';
import { DockModule } from '../dock/dock-module';
import { DownloadsModule } from '../downloads/downloads-module';
import { NotesModule } from '../notes/notes-module';
import { TodosModule } from '../todos/todos-module';
import { CalendarModule } from '../calendar/calendar-module';
import type { FeatureModule } from './feature-module';
import { MailModule } from '../mail/mail-module';
import { WindowMenusSlot } from '../popups/window-menus-slot';

/**
 * Every part's module, in start order. Mail provides the account directory, so it starts before
 * calendar and to-dos; the AI engine starts last, once every part's actions are registered. The dock
 * is part of the browser and borrows its sign-in windows and its windows' pop-ups.
 */
export function createFeatureModules(): ReadonlyArray<FeatureModule> {
  const signInWindows: SignInWindowsSlot = new SignInWindowsSlot();
  const windowMenus: WindowMenusSlot = new WindowMenusSlot();
  return [
    new BrowserModule(signInWindows, windowMenus),
    new DockModule(signInWindows, windowMenus),
    new DownloadsModule(),
    new MailModule(),
    new CalendarModule(),
    new TodosModule(),
    new NotesModule(),
    new AiModule(),
  ];
}
