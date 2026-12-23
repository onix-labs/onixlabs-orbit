import type { MenuEntry } from '@shared/popups/menu-entry';
import { describe, expect, it } from 'vitest';

import type { MediaMenuState } from '../media-menu-state';
import type { PageContextMenuRequest } from '../page-context-menu-request';
import { buildPageMenu } from './build-page-menu';
import type { PageMenuContext } from './page-menu-context';
import { spellingSuggestionIndex } from './spelling-suggestion-index';

const plain: PageContextMenuRequest = {
  x: 10,
  y: 10,
  pageUrl: 'https://page.example/',
  linkUrl: '',
  imageUrl: '',
  selectionText: '',
  isEditable: false,
  misspelledWord: '',
  dictionarySuggestions: [],
  canUndo: false,
  canRedo: false,
  canCut: false,
  canCopy: false,
  canPaste: false,
  canSelectAll: false,
  canGoBack: true,
  canGoForward: false,
};
const pausedVideo: MediaMenuState = {
  isPaused: true,
  isMuted: false,
  hasAudio: true,
  isLooping: true,
  canLoop: true,
  isControlsVisible: false,
  canToggleControls: true,
  canShowPictureInPicture: true,
  isShowingPictureInPicture: false,
  isInError: false,
};
const released: PageMenuContext = { isPackaged: true, isPrivate: false, platform: 'darwin' };

function ids(entries: ReadonlyArray<MenuEntry>): ReadonlyArray<string> {
  return entries.map((entry: MenuEntry): string => entry.id);
}

describe('buildPageMenu', (): void => {
  it('offers back, forward, reload and the source on a plain page', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildPageMenu(plain, released);
    expect(ids(menu)).toEqual([
      'back',
      'forward',
      'reload',
      'separator-0',
      'save-page',
      'save-pdf',
      'print',
      'translate-page',
      'view-source',
    ]);
    expect(menu[1]?.disabled).toBe(true);
    expect(menu[0]?.shortcut).toBe('⌘[');
    expect(menu[8]?.shortcut).toBe('⌥⌘U');
  });

  it('plays, mutes, loops and shows a video’s controls and picture-in-picture, as it stands', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildPageMenu(
      { ...plain, mediaUrl: 'https://page.example/clip.mp4', mediaKind: 'video', media: pausedVideo },
      released,
    );
    expect(ids(menu).slice(0, 6)).toEqual([
      'play-media',
      'mute-media',
      'loop-media',
      'show-media-controls',
      'picture-in-picture',
      'separator-0',
    ]);
    expect(menu.find((entry: MenuEntry): boolean => entry.id === 'loop-media')?.checked).toBe(true);
    const playing: ReadonlyArray<string> = ids(
      buildPageMenu(
        {
          ...plain,
          mediaUrl: 'https://page.example/song.mp3',
          mediaKind: 'audio',
          media: { ...pausedVideo, isPaused: false, isMuted: true, canToggleControls: false },
        },
        released,
      ),
    );
    expect(playing.slice(0, 3)).toEqual(['pause-media', 'unmute-media', 'loop-media']);
    expect(playing).not.toContain('picture-in-picture');
    expect(playing).not.toContain('show-media-controls');
  });

  it('leaves out the controls for a video that failed to load', (): void => {
    const menu: ReadonlyArray<string> = ids(
      buildPageMenu(
        {
          ...plain,
          mediaUrl: 'https://page.example/clip.mp4',
          mediaKind: 'video',
          media: { ...pausedVideo, isInError: true },
        },
        released,
      ),
    );
    expect(menu).not.toContain('play-media');
    expect(menu[0]).toBe('open-media-in-new-tab');
  });

  it('offers what can be done with a video, reloading a frame, and looking up a word on a Mac', (): void => {
    const video: ReadonlyArray<string> = ids(
      buildPageMenu({ ...plain, mediaUrl: 'https://page.example/clip.mp4', mediaKind: 'video' }, released),
    );
    expect(video.slice(0, 3)).toEqual(['open-media-in-new-tab', 'save-media', 'copy-media-address']);
    expect(ids(buildPageMenu({ ...plain, isInFrame: true }, released))).toContain('reload-frame');
    expect(ids(buildPageMenu({ ...plain, isInFrame: true, frameUrl: 'https://frame.example/' }, released))).toContain(
      'view-frame-source',
    );
    expect(ids(buildPageMenu({ ...plain, isInFrame: true, frameUrl: 'about:srcdoc' }, released))).not.toContain(
      'view-frame-source',
    );
    expect(ids(buildPageMenu({ ...plain, frameUrl: 'https://page.example/' }, released))).not.toContain(
      'view-frame-source',
    );
    expect(ids(buildPageMenu({ ...plain, selectionText: 'comet' }, released))).toContain('look-up');
    expect(ids(buildPageMenu({ ...plain, selectionText: 'comet' }, released))).toContain('save-selection-to-notes');
    expect(ids(buildPageMenu(plain, released))).not.toContain('save-selection-to-notes');
    expect(
      ids(buildPageMenu({ ...plain, selectionText: 'comet', pageUrl: 'orbit://settings/' }, released)),
    ).not.toContain('save-selection-to-notes');
    expect(ids(buildPageMenu({ ...plain, selectionText: 'comet' }, { ...released, platform: 'linux' }))).not.toContain(
      'look-up',
    );
  });

  it('offers Inspect in a released Orbit only when the user turned the developer tools on', (): void => {
    expect(ids(buildPageMenu(plain, released))).not.toContain('inspect');
    expect(ids(buildPageMenu(plain, { ...released, allowsDeveloperTools: true }))).toContain('inspect');
  });

  it('offers no source for a page that is not a website', (): void => {
    expect(ids(buildPageMenu({ ...plain, pageUrl: 'view-source:https://page.example/' }, released))).not.toContain(
      'view-source',
    );
  });

  it('offers to translate a website, but not a page that is not one', (): void => {
    expect(
      buildPageMenu(plain, released).find((entry: MenuEntry): boolean => entry.id === 'translate-page'),
    ).toMatchObject({
      label: 'Translate Page…',
    });
    expect(ids(buildPageMenu({ ...plain, pageUrl: 'orbit://settings/' }, released))).not.toContain('translate-page');
  });

  it('offers what can be done with a link, in a private window too', (): void => {
    const request: PageContextMenuRequest = { ...plain, linkUrl: 'https://a.example/' };
    expect(ids(buildPageMenu(request, released)).slice(0, 6)).toEqual([
      'open-link-in-new-tab',
      'open-link-in-new-window',
      'open-link-in-private-window',
      'separator-0',
      'save-link',
      'copy-link',
    ]);
    expect(ids(buildPageMenu(request, { ...released, isPrivate: true }))).not.toContain('open-link-in-private-window');
  });

  it('only opens links to websites', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildPageMenu({ ...plain, linkUrl: 'mailto:a@example.com' }, released);
    expect(menu.find((entry: MenuEntry): boolean => entry.id === 'open-link-in-new-tab')?.disabled).toBe(true);
    expect(menu.find((entry: MenuEntry): boolean => entry.id === 'copy-link')?.disabled).toBeUndefined();
  });

  it('offers to open, save and copy an image', (): void => {
    expect(ids(buildPageMenu({ ...plain, imageUrl: 'https://a.example/cat.png' }, released)).slice(0, 4)).toEqual([
      'open-image-in-new-tab',
      'save-image',
      'copy-image',
      'copy-image-address',
    ]);
  });

  it('offers to copy and search for selected text', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildPageMenu(
      { ...plain, selectionText: 'a very long piece of selected text' },
      released,
    );
    expect(ids(menu).slice(0, 2)).toEqual(['copy', 'search-selection']);
    expect(menu[1]?.label).toBe('Search the Web for “a very long piece of sel…”');
  });

  it('offers the editing commands in a field, as its flags allow', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildPageMenu(
      { ...plain, isEditable: true, canPaste: true, canUndo: true, canSelectAll: true },
      released,
    );
    expect(ids(menu).slice(0, 9)).toEqual([
      'undo',
      'redo',
      'separator-0',
      'cut',
      'copy',
      'paste',
      'paste-and-match-style',
      'separator-1',
      'select-all',
    ]);
    const disabled: ReadonlyArray<string> = menu
      .filter((entry: MenuEntry): boolean => entry.disabled === true)
      .map((entry: MenuEntry): string => entry.id);
    expect(disabled).toEqual(['redo', 'cut', 'copy', 'forward']);
  });

  it('offers the spell checker’s suggestions for a misspelt word, then adding it', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildPageMenu(
      {
        ...plain,
        isEditable: true,
        misspelledWord: 'teh',
        dictionarySuggestions: ['the', 'tea', 'ten', 'tech', 'then', 'there'],
      },
      released,
    );
    expect(menu.slice(0, 5).map((entry: MenuEntry): string => entry.label)).toEqual([
      'the',
      'tea',
      'ten',
      'tech',
      'then',
    ]);
    expect(spellingSuggestionIndex(menu[1]?.id ?? '')).toBe(1);
    expect(menu[5]?.id).toBe('add-to-dictionary');
  });

  it('says when there is nothing to suggest', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildPageMenu(
      { ...plain, isEditable: true, misspelledWord: 'qwzx' },
      released,
    );
    expect(menu[0]).toMatchObject({ label: 'No Spelling Suggestions', disabled: true });
    expect(spellingSuggestionIndex(menu[0]?.id ?? '')).toBeUndefined();
  });

  it('offers Inspect only when Orbit is not packaged', (): void => {
    expect(ids(buildPageMenu(plain, released))).not.toContain('inspect');
    expect(ids(buildPageMenu(plain, { ...released, isPackaged: false })).at(-1)).toBe('inspect');
  });
});
