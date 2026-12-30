import type { BrowserState } from '@shared/browser/browser-state';
import type { FindResult } from '@shared/browser/find-result';
import type { ShellCommand } from '@shared/browser/shell-command';
import type { TabId } from '@shared/browser/tab-id';
import { browserStateChangedContract } from '@shared/ipc/contracts/browser-state-changed-contract';
import { findResultContract } from '@shared/ipc/contracts/find-result-contract';
import { menuCommandContract } from '@shared/ipc/contracts/menu-command-contract';
import { MenuCommand } from '@shared/menus/menu-command';
import { shellCommandContract } from '@shared/ipc/contracts/shell-command-contract';
import { suggestionChosenContract } from '@shared/ipc/contracts/suggestion-chosen-contract';
import type { Suggestion } from '@shared/popups/suggestion';

import type { EventPublisher } from '../../ipc/event-publisher';
import { ShellEvents } from './shell-events';

/**
 * {@link ShellEvents} sent to one window's page through its checked event contracts.
 */
export class PublishedShellEvents extends ShellEvents {
  public constructor(
    private readonly events: EventPublisher,
    private readonly contentsId: number,
  ) {
    super();
  }

  public stateChanged(state: BrowserState): void {
    this.events.publishTo(browserStateChangedContract, this.contentsId, state);
  }

  public found(result: FindResult): void {
    this.events.publishTo(findResultContract, this.contentsId, result);
  }

  public command(command: ShellCommand, tabId?: TabId): void {
    this.events.publishTo(shellCommandContract, this.contentsId, { command, tabId });
  }

  public suggestionChosen(suggestion: Suggestion): void {
    this.events.publishTo(suggestionChosenContract, this.contentsId, suggestion);
  }

  // As File › New Message does, with the link to fill the message from; the window goes to mail.
  public showBrowser(): void {
    this.events.publishTo(menuCommandContract, this.contentsId, { command: MenuCommand.GoBrowser });
  }

  public composeMail(mailto: string): void {
    this.events.publishTo(menuCommandContract, this.contentsId, { command: MenuCommand.NewMessage, mailto });
  }
}
