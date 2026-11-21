import { ChangeDetectionStrategy, Component, signal, type WritableSignal } from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Card } from '@pebble/components/card/card';
import { Checkbox } from '@pebble/components/checkbox/checkbox';
import { Icon } from '@pebble/components/icon/icon';
import { Intent } from '@pebble/core/intent';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import type { NeoDockCandidate } from '@shared/browser/neo-dock-candidate';
import type { NeoImportResult } from '@shared/browser/neo-import-result';
import { NeoImportStatus } from '@shared/browser/neo-import-status';
import type { DockAppState } from '@shared/dock/dock-app-state';
import type { DockState } from '@shared/dock/dock-state';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

/**
 * Settings › Browser › Import from Neo: a one-off import of the pilot's bookmarks (into their own
 * folder) and history (without visits already here), read from Neo's data folder, or from another
 * the user chooses when Neo's isn't found. Neo's docked websites that aren't docked here yet are
 * offered, each ticked, to dock in one go.
 */
@Component({
  selector: 'app-neo-import',
  imports: [Button, Card, Checkbox, Icon],
  templateUrl: './neo-import.html',
  styleUrl: './neo-import.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NeoImport {
  protected readonly statuses: typeof NeoImportStatus = NeoImportStatus;
  protected readonly result: WritableSignal<NeoImportResult | undefined> = signal<NeoImportResult | undefined>(
    undefined,
  );
  /** Neo's docked websites not docked here yet, and whether each is ticked. */
  protected readonly candidates: WritableSignal<ReadonlyArray<NeoDockCandidate>> = signal<
    ReadonlyArray<NeoDockCandidate>
  >([]);
  protected readonly chosen: WritableSignal<ReadonlySet<string>> = signal<ReadonlySet<string>>(new Set<string>());
  protected readonly isBusy: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly toasts: PebbleToasts,
  ) {}

  protected async import(chooseFolder: boolean): Promise<void> {
    this.isBusy.set(true);
    try {
      const result: NeoImportResult = await this.bridge.browser.importFromNeo({ chooseFolder });
      if (result.status === NeoImportStatus.Cancelled) {
        return;
      }
      this.result.set(result);
      const docked: DockState = await this.bridge.dock.getState();
      const offered: ReadonlyArray<NeoDockCandidate> = result.dockedApps.filter(
        (candidate: NeoDockCandidate): boolean =>
          !docked.apps.some((app: DockAppState): boolean => app.homeUrl === candidate.homeUrl),
      );
      this.candidates.set(offered);
      this.chosen.set(new Set<string>(offered.map((candidate: NeoDockCandidate): string => candidate.homeUrl)));
    } catch {
      this.toasts.show('Orbit could not import from Neo.', Intent.Danger);
    } finally {
      this.isBusy.set(false);
    }
  }

  protected isChosen(candidate: NeoDockCandidate): boolean {
    return this.chosen().has(candidate.homeUrl);
  }

  protected choose(candidate: NeoDockCandidate, isChosen: boolean): void {
    const next: Set<string> = new Set<string>(this.chosen());
    if (isChosen) {
      next.add(candidate.homeUrl);
    } else {
      next.delete(candidate.homeUrl);
    }
    this.chosen.set(next);
  }

  protected async dockChosen(): Promise<void> {
    const picked: ReadonlyArray<NeoDockCandidate> = this.candidates().filter((candidate: NeoDockCandidate): boolean =>
      this.isChosen(candidate),
    );
    this.isBusy.set(true);
    let docked: number = 0;
    try {
      for (const candidate of picked) {
        const app: DockAppState = await this.bridge.dock.addApp({
          name: candidate.name,
          homeUrl: candidate.homeUrl,
          copyBrowserSignIn: false,
        });
        if (candidate.isMuted) {
          await this.bridge.dock.updateApp({ appId: app.id, isMuted: true });
        }
        docked++;
      }
      this.toasts.show(
        docked === 1 ? 'Docked 1 app from Neo.' : `Docked ${String(docked)} apps from Neo.`,
        Intent.Success,
      );
    } catch {
      this.toasts.show('Orbit could not dock every app from Neo.', Intent.Danger);
    } finally {
      this.candidates.set(
        this.candidates().filter(
          (candidate: NeoDockCandidate): boolean => !picked.slice(0, docked).includes(candidate),
        ),
      );
      this.isBusy.set(false);
    }
  }
}
