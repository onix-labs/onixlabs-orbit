import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { NowPlayingCommand } from '@shared/media/now-playing-command';
import { NowPlayingSourceKind } from '@shared/media/now-playing-source-kind';
import type { NowPlayingTrack } from '@shared/media/now-playing-track';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../core/platform/preview-orbit-bridge';
import { MediaWidget } from './media-widget';

const track: NowPlayingTrack = {
  kind: NowPlayingSourceKind.Tab,
  title: 'Song',
  artist: 'Band',
  artworkUrl: undefined,
  iconUrl: undefined,
  isPlaying: true,
  isMuted: false,
  canGoNext: true,
  canGoPrevious: false,
};

function button(fixture: ComponentFixture<MediaWidget>, id: string): HTMLButtonElement {
  const found: HTMLElement | undefined = queryByTestId(fixture, id);
  if (!(found instanceof HTMLButtonElement)) {
    throw new Error(`No ${id}.`);
  }
  return found;
}

describe('MediaWidget', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<MediaWidget>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(MediaWidget);
    await fixture.whenStable();
  });

  it('stays hidden until something plays, then shows the track, and hides again', async (): Promise<void> => {
    expect(queryByTestId(fixture, 'media-widget')).toBeUndefined();

    bridge.media.show({ track });
    await fixture.whenStable();

    expect(button(fixture, 'media-show').title).toBe('Song — Band');
    expect(button(fixture, 'media-show').textContent.trim()).toBe('');
    expect(button(fixture, 'media-toggle').getAttribute('aria-label')).toBe('Pause');

    bridge.media.show({ track: undefined });
    await fixture.whenStable();

    expect(queryByTestId(fixture, 'media-widget')).toBeUndefined();
  });

  it('shows the track’s artwork, else the page’s icon, else a note', async (): Promise<void> => {
    const picture: () => string | null | undefined = (): string | null | undefined =>
      button(fixture, 'media-show').querySelector('img')?.getAttribute('src');

    bridge.media.show({
      track: { ...track, artworkUrl: 'https://music.example/cover.png', iconUrl: 'https://music.example/icon.png' },
    });
    await fixture.whenStable();
    expect(picture()).toBe('https://music.example/cover.png');

    bridge.media.show({ track: { ...track, iconUrl: 'https://music.example/icon.png' } });
    await fixture.whenStable();
    expect(picture()).toBe('https://music.example/icon.png');

    bridge.media.show({ track });
    await fixture.whenStable();
    expect(picture()).toBeUndefined();
    expect(button(fixture, 'media-show').querySelector('pebble-icon')).not.toBeNull();
  });

  it('sends each button’s command', async (): Promise<void> => {
    bridge.media.show({ track: { ...track, canGoPrevious: true } });
    await fixture.whenStable();

    for (const id of ['media-toggle', 'media-next', 'media-previous', 'media-mute', 'media-show']) {
      button(fixture, id).click();
    }
    await fixture.whenStable();

    expect(bridge.media.commands).toEqual([
      NowPlayingCommand.Toggle,
      NowPlayingCommand.Next,
      NowPlayingCommand.Previous,
      NowPlayingCommand.ToggleMute,
      NowPlayingCommand.Show,
    ]);
  });

  it('greys out next and previous when the page doesn’t offer them', async (): Promise<void> => {
    bridge.media.show({ track: { ...track, canGoNext: false, isPlaying: false, isMuted: true } });
    await fixture.whenStable();

    expect(button(fixture, 'media-next').disabled).toBe(true);
    expect(button(fixture, 'media-previous').disabled).toBe(true);
    expect(button(fixture, 'media-toggle').getAttribute('aria-label')).toBe('Play');
    expect(button(fixture, 'media-mute').getAttribute('aria-label')).toBe('Unmute');
  });
});
