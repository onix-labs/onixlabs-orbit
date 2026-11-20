import { Dialog, DialogConfig, type DialogRef } from '@angular/cdk/dialog';
import { createGlobalPositionStrategy, type GlobalPositionStrategy } from '@angular/cdk/overlay';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  Injector,
  input,
  type InputSignal,
  model,
  type ModelSignal,
  type OnDestroy,
  type Signal,
  type TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';

import { nextId } from '../../core/next-id';
import { CloseButton } from '../close-button/close-button';
import { OffcanvasSide } from './offcanvas-side';

/**
 * A side sheet that slides over the window from its end (or start) edge, for details and settings
 * that don't need a page of their own. Modal while open: focus is trapped in it, and Escape, the
 * backdrop or its close button close it, setting `open` back to `false`:
 *
 * ```html
 * <pebble-offcanvas heading="Event details" [(open)]="detailsOpen">…</pebble-offcanvas>
 * ```
 */
@Component({
  selector: 'pebble-offcanvas',
  imports: [CloseButton],
  templateUrl: './offcanvas.html',
  styleUrl: './offcanvas.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Offcanvas implements OnDestroy {
  public readonly heading: InputSignal<string> = input.required<string>();
  public readonly open: ModelSignal<boolean> = model<boolean>(false);
  public readonly side: InputSignal<OffcanvasSide> = input<OffcanvasSide>(OffcanvasSide.End);
  /** Any CSS width; never wider than the window. */
  public readonly width: InputSignal<string> = input<string>('24rem');
  public readonly closeLabel: InputSignal<string> = input<string>('Close');

  protected readonly headingId: string = nextId('pebble-offcanvas-heading');
  private readonly sheet: Signal<TemplateRef<unknown>> = viewChild.required<TemplateRef<unknown>>('sheet');
  private dialogRef: DialogRef | undefined;

  public constructor(
    private readonly dialog: Dialog,
    private readonly injector: Injector,
  ) {
    effect((): void => {
      if (this.open()) {
        untracked((): void => {
          this.show();
        });
      } else {
        this.dialogRef?.close();
      }
    });
  }

  public ngOnDestroy(): void {
    this.dialogRef?.close();
  }

  protected close(): void {
    this.open.set(false);
  }

  private show(): void {
    if (this.dialogRef !== undefined) {
      return;
    }
    const position: GlobalPositionStrategy = createGlobalPositionStrategy(this.injector).top('0');
    const config: DialogConfig<unknown, DialogRef> = new DialogConfig<unknown, DialogRef>();
    config.ariaLabelledBy = this.headingId;
    config.ariaModal = true;
    config.positionStrategy = this.side() === OffcanvasSide.Start ? position.left('0') : position.right('0');
    config.width = this.width();
    config.maxWidth = '100vw';
    config.height = '100%';
    config.panelClass = ['pebble-side-sheet-pane', `pebble-side-sheet-pane--${this.side()}`];
    config.backdropClass = 'pebble-overlay-backdrop';
    config.autoFocus = 'first-tabbable';
    config.restoreFocus = true;
    const ref: DialogRef = this.dialog.open(this.sheet(), config);
    this.dialogRef = ref;
    ref.closed.subscribe((): void => {
      this.dialogRef = undefined;
      this.open.set(false);
    });
  }
}
