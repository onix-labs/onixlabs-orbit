import type { BrowserWindow, Rectangle } from 'electron';

import type { WindowPlacement } from '../session/window-placement';
import { FieldEdit } from './field-edit';
import { WindowShell } from './window-shell';

/**
 * {@link WindowShell} over an Orbit `BrowserWindow`.
 */
export class ElectronWindowShell extends WindowShell {
  public readonly contentsId: number;

  public constructor(private readonly window: BrowserWindow) {
    super();
    this.contentsId = window.webContents.id;
  }

  public setKeepOnTop(keepOnTop: boolean): void {
    if (!this.window.isDestroyed()) {
      this.window.setAlwaysOnTop(keepOnTop, 'floating');
    }
  }

  public setPinnedInPlace(isPinned: boolean): void {
    if (!this.window.isDestroyed()) {
      this.window.setMovable(!isPinned);
      this.window.setResizable(!isPinned);
      this.window.setMaximizable(!isPinned);
    }
  }

  public placement(): WindowPlacement | undefined {
    if (this.window.isDestroyed()) {
      return undefined;
    }
    const bounds: Rectangle = this.window.getNormalBounds();
    return { ...bounds, isMaximized: this.window.isMaximized() };
  }

  public edit(edit: FieldEdit): void {
    if (this.window.isDestroyed()) {
      return;
    }
    const contents: Electron.WebContents = this.window.webContents;
    switch (edit) {
      case FieldEdit.Cut:
        contents.cut();
        return;
      case FieldEdit.Copy:
        contents.copy();
        return;
      case FieldEdit.Paste:
        contents.paste();
        return;
      case FieldEdit.SelectAll:
        contents.selectAll();
        return;
    }
  }

  public bringToFront(): void {
    if (!this.window.isDestroyed()) {
      if (this.window.isMinimized()) {
        this.window.restore();
      }
      this.window.show();
      this.window.focus();
    }
  }

  public close(): void {
    if (!this.window.isDestroyed()) {
      this.window.close();
    }
  }
}
