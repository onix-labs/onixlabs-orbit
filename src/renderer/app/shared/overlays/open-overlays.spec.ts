import { OverlayContainer } from '@angular/cdk/overlay';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { OpenOverlays } from './open-overlays';

async function settle(): Promise<void> {
  await new Promise<void>((resolve: () => void): void => {
    setTimeout(resolve, 0);
  });
}

function addPane(container: HTMLElement, className: string): HTMLElement {
  const pane: HTMLElement = document.createElement('div');
  pane.className = `cdk-overlay-pane ${className}`;
  container.append(pane);
  return pane;
}

describe('OpenOverlays', (): void => {
  let container: HTMLElement;
  let overlays: OpenOverlays;

  beforeEach((): void => {
    container = TestBed.inject(OverlayContainer).getContainerElement();
    container.replaceChildren();
    overlays = TestBed.inject(OpenOverlays);
  });

  it('is open while a popover or dialog shows something, and closed once it empties', async (): Promise<void> => {
    expect(overlays.isOpen()).toBe(false);
    const pane: HTMLElement = addPane(container, 'pebble-popover-pane');
    await settle();
    expect(overlays.isOpen()).toBe(false);
    pane.append(document.createElement('section'));
    await settle();
    expect(overlays.isOpen()).toBe(true);
    pane.replaceChildren();
    await settle();
    expect(overlays.isOpen()).toBe(false);
  });

  it('leaves tooltips out, since they never hide a page', async (): Promise<void> => {
    addPane(container, 'pebble-tooltip-pane').append(document.createElement('span'));
    await settle();
    expect(overlays.isOpen()).toBe(false);
  });

  it('counts a panel of the window’s own as open until it says it closed', (): void => {
    const first: () => void = overlays.cover();
    const second: () => void = overlays.cover();
    first();
    first();
    expect(overlays.isOpen()).toBe(true);
    second();
    expect(overlays.isOpen()).toBe(false);
  });
});
