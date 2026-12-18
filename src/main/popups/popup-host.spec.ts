import { DialogButtonRole } from '@shared/popups/dialog-button-role';
import type { DialogResult } from '@shared/popups/dialog-result';
import { MenuEntryKind } from '@shared/popups/menu-entry-kind';
import { PopupChoiceKind } from '@shared/popups/popup-choice-kind';
import type { PopupContent } from '@shared/popups/popup-content';
import { PopupKind } from '@shared/popups/popup-kind';
import { PopupMode } from '@shared/popups/popup-mode';
import { PopupPlacement } from '@shared/popups/popup-placement';
import { popupShadowInset } from '@shared/popups/popup-shadow-inset';
import type { Suggestion } from '@shared/popups/suggestion';
import { SuggestionKind } from '@shared/popups/suggestion-kind';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PopupBlurListener } from './popup-blur-listener';
import { PopupHost } from './popup-host';
import { PopupParent } from './popup-parent';
import { PopupSurface } from './popup-surface';
import { PopupSurfaceFactory } from './popup-surface-factory';
import type { ScreenPoint } from './screen-point';
import type { ScreenRectangle } from './screen-rectangle';

class FakeSurface extends PopupSurface {
  public readonly sent: Array<PopupContent | undefined> = [];
  public bounds: ScreenRectangle | undefined = undefined;
  public shownWithFocus: boolean | undefined = undefined;
  public isDestroyed: boolean = false;
  private blur: PopupBlurListener | undefined = undefined;

  public constructor(
    public readonly contentsId: number,
    public readonly mode: PopupMode,
  ) {
    super();
  }

  public get last(): PopupContent | undefined {
    return this.sent.at(-1);
  }

  public send(content: PopupContent | undefined): void {
    this.sent.push(content);
  }

  public place(bounds: ScreenRectangle): void {
    this.bounds = bounds;
  }

  public show(takeFocus: boolean): void {
    this.shownWithFocus = takeFocus;
  }

  public hide(): void {
    this.shownWithFocus = undefined;
  }

  public isShown(): boolean {
    return this.shownWithFocus !== undefined;
  }

  public onBlur(listener: PopupBlurListener): void {
    this.blur = listener;
  }

  public blurNow(): void {
    this.blur?.();
  }

  public destroy(): void {
    this.isDestroyed = true;
  }
}

class FakeFactory extends PopupSurfaceFactory {
  public readonly surfaces: Array<FakeSurface> = [];

  public create(mode: PopupMode): FakeSurface {
    const surface: FakeSurface = new FakeSurface(100 + this.surfaces.length, mode);
    this.surfaces.push(surface);
    return surface;
  }

  public of(mode: PopupMode): FakeSurface {
    const surface: FakeSurface | undefined = this.surfaces.find(
      (candidate: FakeSurface): boolean => candidate.mode === mode,
    );
    if (surface === undefined) {
      throw new Error(`No ${mode} surface.`);
    }
    return surface;
  }
}

class FakeParent extends PopupParent {
  public focused: number = 0;
  private displaced: PopupBlurListener | undefined = undefined;
  private blurred: PopupBlurListener | undefined = undefined;

  public contentBounds(): ScreenRectangle {
    return { x: 100, y: 50, width: 1000, height: 700 };
  }

  public workAreaFor(): ScreenRectangle {
    return { x: 0, y: 0, width: 1440, height: 900 };
  }

  public pointer(): ScreenPoint {
    return { x: 400, y: 300 };
  }

  public focus(): void {
    this.focused++;
  }

  public onDisplaced(listener: PopupBlurListener): void {
    this.displaced = listener;
  }

  public onBlur(listener: PopupBlurListener): void {
    this.blurred = listener;
  }

  public move(): void {
    this.displaced?.();
  }

  public blur(): void {
    this.blurred?.();
  }
}

describe('PopupHost', (): void => {
  let factory: FakeFactory;
  let parent: FakeParent;
  let now: number;
  let host: PopupHost;

  beforeEach((): void => {
    factory = new FakeFactory();
    parent = new FakeParent();
    now = 1_000;
    host = new PopupHost(factory, parent, (): number => now);
  });

  afterEach((): void => {
    vi.useRealTimers();
  });

  function interactive(): FakeSurface {
    return factory.of(PopupMode.Interactive);
  }

  function passive(): FakeSurface {
    return factory.of(PopupMode.Passive);
  }

  it('sends a menu, then fits and shows it once it reports its size', async (): Promise<void> => {
    const chosen: Promise<string | undefined> = host.showMenu(
      { x: 10, y: 10, width: 30, height: 30 },
      PopupPlacement.BelowStart,
      'Browser',
      [{ kind: MenuEntryKind.Item, id: 'new-window', label: 'New Window' }],
    );
    const surface: FakeSurface = interactive();
    expect(surface.last).toMatchObject({ kind: PopupKind.Menu, label: 'Browser' });
    expect(surface.isShown()).toBe(false);

    host.receiveSize(surface.contentsId, { sequence: surface.last?.sequence ?? -1, width: 240, height: 120 });
    // The panel lines up below the button's start; the window reaches out round it by the shadow's margin.
    expect(surface.bounds).toEqual({ x: 110 - popupShadowInset, y: 90 - popupShadowInset, width: 240, height: 120 });
    expect(surface.shownWithFocus).toBe(true);

    host.receiveChoice(surface.contentsId, {
      sequence: surface.last?.sequence ?? -1,
      kind: PopupChoiceKind.Chosen,
      itemId: 'new-window',
    });
    await expect(chosen).resolves.toBe('new-window');
    expect(surface.isShown()).toBe(false);
    expect(parent.focused).toBe(1);
  });

  it('ignores a size or an answer meant for an earlier content', async (): Promise<void> => {
    const first: Promise<string | undefined> = host.showMenuAtPointer('One', []);
    const firstSequence: number = interactive().last?.sequence ?? -1;
    const second: Promise<string | undefined> = host.showMenuAtPointer('Two', []);
    await expect(first).resolves.toBeUndefined();

    host.receiveSize(interactive().contentsId, { sequence: firstSequence, width: 200, height: 100 });
    expect(interactive().isShown()).toBe(false);
    host.receiveChoice(interactive().contentsId, {
      sequence: firstSequence,
      kind: PopupChoiceKind.Chosen,
      itemId: 'x',
    });
    expect(interactive().last).toMatchObject({ label: 'Two' });
    host.dismissAll();
    await expect(second).resolves.toBeUndefined();
  });

  it('opens a context menu beside the pointer', (): void => {
    void host.showMenuAtPointer('Page', []);
    expect(host.pointerAnchor()).toEqual({ x: 300, y: 250, width: 0, height: 0 });
  });

  it('answers a dialog with the button and fields', async (): Promise<void> => {
    const result: Promise<DialogResult | undefined> = host.showDialog(
      { x: 0, y: 0, width: 1000, height: 0 },
      PopupPlacement.BelowCenter,
      { title: 'Allow?', fields: [], buttons: [{ id: 'allow', label: 'Allow', role: DialogButtonRole.Primary }] },
    );
    host.receiveChoice(interactive().contentsId, {
      sequence: interactive().last?.sequence ?? -1,
      kind: PopupChoiceKind.Submitted,
      result: { buttonId: 'allow', values: {} },
    });
    await expect(result).resolves.toEqual({ buttonId: 'allow', values: {} });
  });

  it('closes an interactive pop-up when it loses focus, and a click on its button does not reopen it', async () => {
    const anchor: ScreenRectangle = { x: 10, y: 10, width: 30, height: 30 };
    const menu: Promise<string | undefined> = host.showMenu(anchor, PopupPlacement.BelowStart, 'Menu', []);
    host.receiveSize(interactive().contentsId, {
      sequence: interactive().last?.sequence ?? -1,
      width: 200,
      height: 100,
    });
    interactive().blurNow();
    await expect(menu).resolves.toBeUndefined();
    now += 100;
    const again: Promise<string | undefined> = host.showMenu(anchor, PopupPlacement.BelowStart, 'Menu', []);
    await expect(again).resolves.toBeUndefined();
    now += 1_000;
    void host.showMenu(anchor, PopupPlacement.BelowStart, 'Menu', []);
    expect(interactive().last).toMatchObject({ label: 'Menu' });
  });

  it('keeps a menu shown again at once when the last one’s window, hiding, loses focus', async (): Promise<void> => {
    const first: Promise<string | undefined> = host.showMenuAtPointer('Tabs', []);
    host.receiveSize(interactive().contentsId, {
      sequence: interactive().last?.sequence ?? -1,
      width: 200,
      height: 100,
    });
    host.receiveChoice(interactive().contentsId, {
      sequence: interactive().last?.sequence ?? -1,
      kind: PopupChoiceKind.Chosen,
      itemId: 'close:tab-2',
    });
    await expect(first).resolves.toBe('close:tab-2');
    void host.showMenuAtPointer('Tabs', []);
    // The hidden window's blur arrives after the new menu was sent, before it is shown.
    interactive().blurNow();
    expect(interactive().last).toMatchObject({ label: 'Tabs' });
  });

  it('dismisses everything when the window moves', async (): Promise<void> => {
    const menu: Promise<string | undefined> = host.showMenuAtPointer('Page', []);
    parent.move();
    await expect(menu).resolves.toBeUndefined();
  });

  it('updates the suggestions in place and reports a click by index', (): void => {
    const chosen: Array<number> = [];
    const anchor: ScreenRectangle = { x: 80, y: 40, width: 600, height: 32 };
    const suggestion: Suggestion = {
      kind: SuggestionKind.Search,
      title: 'orbit',
      url: 'https://duckduckgo.com/?q=orbit',
    };
    host.showSuggestions(anchor, [suggestion], -1, (index: number): void => {
      chosen.push(index);
    });
    host.showSuggestions(anchor, [suggestion, suggestion], 1, (index: number): void => {
      chosen.push(index);
    });
    expect(passive().last).toMatchObject({ kind: PopupKind.Suggestions, selectedIndex: 1, width: 600 });
    host.receiveSize(passive().contentsId, { sequence: passive().last?.sequence ?? -1, width: 624, height: 100 });
    expect(passive().shownWithFocus).toBe(false);
    host.receiveChoice(passive().contentsId, {
      sequence: passive().last?.sequence ?? -1,
      kind: PopupChoiceKind.Chosen,
      itemId: '1',
    });
    expect(chosen).toEqual([1]);
  });

  it('hides the suggestions when there are none', (): void => {
    const anchor: ScreenRectangle = { x: 0, y: 0, width: 100, height: 20 };
    host.showSuggestions(anchor, [{ kind: SuggestionKind.Search, title: 'a', url: 'https://a.example/' }], -1, () => {
      // Not chosen in this test.
    });
    host.showSuggestions(anchor, [], -1, () => {
      // Not chosen in this test.
    });
    expect(passive().last).toBeUndefined();
  });

  it('times a notice out', async (): Promise<void> => {
    vi.useFakeTimers();
    const notice: Promise<string | undefined> = host.showNotice(
      { x: 0, y: 0, width: 100, height: 0 },
      PopupPlacement.BelowCenter,
      { message: 'Zoomed to 110%', buttons: [], durationMs: 2_000 },
    );
    vi.advanceTimersByTime(2_000);
    await expect(notice).resolves.toBeUndefined();
    expect(passive().last).toBeUndefined();
  });

  it('only answers the pop-up windows it owns', (): void => {
    void host.showMenuAtPointer('Page', []);
    expect(host.owns(interactive().contentsId)).toBe(true);
    expect(host.owns(1)).toBe(false);
    expect(host.contentFor(1)).toBeUndefined();
  });

  it('destroys its windows when its window closes', (): void => {
    host.prepare();
    host.dispose();
    expect(factory.surfaces.every((surface: FakeSurface): boolean => surface.isDestroyed)).toBe(true);
  });
});
