import { PermissionDecision } from '@shared/browser/permission-decision';
import type { SitePermission } from '@shared/browser/site-permission';

import { classifyPermission } from './classify-permission';
import { originOf } from './origin-of';
import type { PermissionAsk } from './permission-ask';
import type { PermissionHandling } from './permission-handling';
import { PermissionHandlingKind } from './permission-handling-kind';
import type { PermissionPrompter } from './permission-prompter';
import type { SitePermissionAnswers } from './site-permission-answers';

/**
 * Answers a browser session's permission requests: some at once, the rest by asking the user once
 * per site (through a pop-up over the page) and remembering the answer. A prompt that is dismissed
 * refuses this time and asks again next time. Two requests for the same thing at once share a
 * prompt.
 */
export class PermissionGate {
  private readonly pending: Map<string, Promise<boolean>> = new Map<string, Promise<boolean>>();

  /**
   * @param answers The answers kept.
   * @param prompter Asks the user.
   * @param askedEveryTime Permissions whose answer is never kept, so the user is asked each time (a
   * private window's location).
   */
  public constructor(
    private readonly answers: SitePermissionAnswers,
    private readonly prompter: PermissionPrompter,
    private readonly askedEveryTime: ReadonlySet<SitePermission> = new Set<SitePermission>(),
  ) {}

  public async request(ask: PermissionAsk): Promise<boolean> {
    const handling: PermissionHandling = classifyPermission(ask.permission, ask.mediaTypes);
    const origin: string | undefined = originOf(ask.url);
    if (handling.kind !== PermissionHandlingKind.Ask) {
      return handling.kind === PermissionHandlingKind.Allow;
    }
    if (origin === undefined) {
      return false;
    }
    const decided: boolean | undefined = this.decided(origin, handling.permissions);
    if (decided !== undefined) {
      return decided;
    }
    const key: string = `${String(ask.contentsId)} ${origin} ${handling.permissions.join(',')}`;
    const existing: Promise<boolean> | undefined = this.pending.get(key);
    if (existing !== undefined) {
      return existing;
    }
    const prompt: Promise<boolean> = this.prompt(ask.contentsId, origin, handling.permissions);
    this.pending.set(key, prompt);
    try {
      return await prompt;
    } finally {
      this.pending.delete(key);
    }
  }

  /**
   * Answers Chromium's synchronous checks, such as `Notification.permission`. Undecided reads as
   * refused: Electron can't tell a page "not decided yet".
   * @param url The address of the page checking.
   * @param permission Electron's name for the permission.
   * @param mediaType The device, for media checks.
   * @returns Returns whether the page has the permission.
   */
  public check(url: string, permission: string, mediaType: string | undefined): boolean {
    const handling: PermissionHandling = classifyPermission(permission, mediaType === undefined ? [] : [mediaType]);
    if (handling.kind !== PermissionHandlingKind.Ask) {
      return handling.kind === PermissionHandlingKind.Allow;
    }
    const origin: string | undefined = originOf(url);
    return origin !== undefined && this.decided(origin, handling.permissions) === true;
  }

  private decided(origin: string, permissions: ReadonlyArray<SitePermission>): boolean | undefined {
    const decisions: ReadonlyArray<PermissionDecision | undefined> = permissions.map(
      (permission: SitePermission): PermissionDecision | undefined => this.answers.decisionFor(origin, permission),
    );
    if (decisions.includes(PermissionDecision.Block)) {
      return false;
    }
    return decisions.every((decision: PermissionDecision | undefined): boolean => decision === PermissionDecision.Allow)
      ? true
      : undefined;
  }

  private async prompt(
    contentsId: number,
    origin: string,
    permissions: ReadonlyArray<SitePermission>,
  ): Promise<boolean> {
    const decision: PermissionDecision | undefined = await this.prompter.ask(contentsId, origin, permissions);
    if (decision === undefined) {
      return false;
    }
    for (const permission of permissions) {
      if (!this.askedEveryTime.has(permission)) {
        await this.answers.remember({ origin, permission, decision });
      }
    }
    return decision === PermissionDecision.Allow;
  }
}
