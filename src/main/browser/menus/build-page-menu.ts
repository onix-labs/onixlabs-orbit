import type { MenuEntry } from '@shared/popups/menu-entry';

import { isWebUrl } from '../is-web-url';
import type { MediaMenuState } from '../media-menu-state';
import type { PageContextMenuRequest } from '../page-context-menu-request';
import { formatShortcut } from './format-shortcut';
import { MenuEntries } from './menu-entries';
import { PageMenuCommand } from './page-menu-command';
import type { PageMenuContext } from './page-menu-context';
import { spellingSuggestionId } from './spelling-suggestion-id';

const longestQuote: number = 24;
const spellingSuggestionsShown: number = 5;

/**
 * The menu for a right-click on a page, from Neo's: spelling in a field, what can be done with the
 * link, image or text under the pointer, editing in a field, then going back, forward, reloading,
 * keeping, printing or translating the page (through the assistant) and the page's source. Inspect
 * is only offered while Orbit is not packaged, so a released app never hands a page's internals to
 * whoever is at the keyboard.
 * @param request What was under the pointer.
 * @param context The window the page is in.
 * @returns Returns the menu's lines.
 */
export function buildPageMenu(request: PageContextMenuRequest, context: PageMenuContext): ReadonlyArray<MenuEntry> {
  const menu: MenuEntries = new MenuEntries();
  const shortcut: (accelerator: string) => string = (accelerator: string): string =>
    formatShortcut(accelerator, context.platform);
  if (request.isEditable && request.misspelledWord !== '') {
    addSpelling(menu, request);
  }
  if (request.linkUrl !== '') {
    const isWeb: boolean = isWebUrl(request.linkUrl);
    menu
      .item(PageMenuCommand.OpenLinkInNewTab, 'Open Link in New Tab', { icon: 'external-link', disabled: !isWeb })
      .item(PageMenuCommand.OpenLinkInNewWindow, 'Open Link in New Window', { icon: 'app-window', disabled: !isWeb });
    // In a private window, a new window is already private.
    if (!context.isPrivate) {
      menu.item(PageMenuCommand.OpenLinkInPrivateWindow, 'Open Link in Private Window', {
        icon: 'detective',
        disabled: !isWeb,
      });
    }
    menu
      .separator()
      .item(PageMenuCommand.SaveLink, 'Save Link As…', { icon: 'download', disabled: !isWeb })
      .item(PageMenuCommand.CopyLink, 'Copy Link Address', { icon: 'link' })
      .separator();
  }
  if (request.imageUrl !== '') {
    menu
      .item(PageMenuCommand.OpenImageInNewTab, 'Open Image in New Tab', {
        icon: 'image',
        disabled: !isWebUrl(request.imageUrl),
      })
      .item(PageMenuCommand.SaveImage, 'Save Image As…', { icon: 'download' })
      .item(PageMenuCommand.CopyImage, 'Copy Image', { icon: 'copy' })
      .item(PageMenuCommand.CopyImageAddress, 'Copy Image Address', { icon: 'photo' })
      .separator();
  }
  const media: string = request.mediaUrl ?? '';
  // A stream has no address to open or save, but can still be played, muted and so on.
  if (request.media !== undefined && !request.media.isInError) {
    addMediaControls(menu, request.media, request.mediaKind === 'video');
  }
  if (media !== '') {
    const noun: string = request.mediaKind === 'audio' ? 'Audio' : 'Video';
    const isWeb: boolean = isWebUrl(media);
    menu
      .item(PageMenuCommand.OpenMediaInNewTab, `Open ${noun} in New Tab`, { icon: 'external-link', disabled: !isWeb })
      .item(PageMenuCommand.SaveMedia, `Save ${noun} As…`, { icon: 'download', disabled: !isWeb })
      .item(PageMenuCommand.CopyMediaAddress, `Copy ${noun} Address`, { icon: 'link' })
      .separator();
  }
  const selection: string = request.selectionText.trim().replace(/\s+/g, ' ');
  if (request.isEditable) {
    addEditing(menu, request, shortcut);
  } else if (selection !== '') {
    menu.item(PageMenuCommand.Copy, 'Copy', { icon: 'copy', shortcut: shortcut('CmdOrCtrl+C') });
  }
  if (selection !== '') {
    const quote: string = selection.length > longestQuote ? `${selection.slice(0, longestQuote)}…` : selection;
    menu.item(PageMenuCommand.SearchSelection, `Search the Web for “${quote}”`, { icon: 'search' });
    if (context.platform === 'darwin') {
      menu.item(PageMenuCommand.LookUp, `Look Up “${quote}”`, { icon: 'book' });
    }
    if (isWebUrl(request.pageUrl)) {
      menu.item(PageMenuCommand.SaveSelectionToNotes, 'Save Selection to Notes', { icon: 'notes' });
    }
  }
  menu
    .separator()
    .item(PageMenuCommand.Back, 'Back', {
      icon: 'arrow-left',
      disabled: !request.canGoBack,
      shortcut: shortcut('CmdOrCtrl+['),
    })
    .item(PageMenuCommand.Forward, 'Forward', {
      icon: 'arrow-right',
      disabled: !request.canGoForward,
      shortcut: shortcut('CmdOrCtrl+]'),
    })
    .item(PageMenuCommand.Reload, 'Reload', { icon: 'refresh', shortcut: shortcut('CmdOrCtrl+R') });
  if (request.isInFrame === true) {
    menu.item(PageMenuCommand.ReloadFrame, 'Reload Frame', { icon: 'refresh' });
  }
  if (isWebUrl(request.pageUrl)) {
    menu
      .separator()
      .item(PageMenuCommand.SavePage, 'Save Page As…', { icon: 'download', shortcut: shortcut('CmdOrCtrl+S') })
      .item(PageMenuCommand.SavePdf, 'Save as PDF…', { icon: 'file-pdf' })
      .item(PageMenuCommand.Print, 'Print…', { icon: 'printer', shortcut: shortcut('CmdOrCtrl+P') })
      .item(PageMenuCommand.TranslatePage, 'Translate Page…', { icon: 'translate' });
    menu.item(PageMenuCommand.ViewSource, 'View Page Source', {
      icon: 'file-code',
      shortcut: shortcut('Alt+CmdOrCtrl+U'),
    });
    // A frame written by the page itself (`about:srcdoc`) has no address to fetch a source from.
    if (request.isInFrame === true && isWebUrl(request.frameUrl ?? '')) {
      menu.item(PageMenuCommand.ViewFrameSource, 'View Frame Source', { icon: 'file-code' });
    }
  }
  if (!context.isPackaged || context.allowsDeveloperTools === true) {
    menu.separator().item(PageMenuCommand.Inspect, 'Inspect', { icon: 'code' });
  }
  return menu.build();
}

// Play or pause, mute, loop, the controls and picture-in-picture, as Chrome's menu has them.
function addMediaControls(menu: MenuEntries, media: MediaMenuState, isVideo: boolean): void {
  menu
    .item(media.isPaused ? PageMenuCommand.PlayMedia : PageMenuCommand.PauseMedia, media.isPaused ? 'Play' : 'Pause', {
      icon: media.isPaused ? 'player-play' : 'player-pause',
    })
    .item(media.isMuted ? PageMenuCommand.UnmuteMedia : PageMenuCommand.MuteMedia, media.isMuted ? 'Unmute' : 'Mute', {
      icon: media.isMuted ? 'volume' : 'volume-off',
      disabled: isVideo && !media.hasAudio,
    })
    .item(PageMenuCommand.LoopMedia, 'Loop', { icon: 'repeat', checked: media.isLooping, disabled: !media.canLoop });
  if (media.canToggleControls) {
    menu.item(PageMenuCommand.ShowMediaControls, 'Show Controls', {
      icon: 'sliders-horizontal',
      checked: media.isControlsVisible,
    });
  }
  if (isVideo) {
    menu.item(PageMenuCommand.PictureInPicture, 'Picture in Picture', {
      icon: 'picture-in-picture',
      checked: media.isShowingPictureInPicture,
      disabled: !media.canShowPictureInPicture,
    });
  }
  menu.separator();
}

function addSpelling(menu: MenuEntries, request: PageContextMenuRequest): void {
  const suggestions: ReadonlyArray<string> = request.dictionarySuggestions.slice(0, spellingSuggestionsShown);
  suggestions.forEach((suggestion: string, index: number): void => {
    menu.item(spellingSuggestionId(index), suggestion);
  });
  if (suggestions.length === 0) {
    menu.item(PageMenuCommand.ReplaceMisspelling, 'No Spelling Suggestions', { disabled: true });
  }
  menu.item(PageMenuCommand.AddToDictionary, 'Add to Dictionary', { icon: 'book' }).separator();
}

function addEditing(
  menu: MenuEntries,
  request: PageContextMenuRequest,
  shortcut: (accelerator: string) => string,
): void {
  menu
    .item(PageMenuCommand.Undo, 'Undo', { disabled: !request.canUndo, shortcut: shortcut('CmdOrCtrl+Z') })
    .item(PageMenuCommand.Redo, 'Redo', { disabled: !request.canRedo, shortcut: shortcut('CmdOrCtrl+Shift+Z') })
    .separator()
    .item(PageMenuCommand.Cut, 'Cut', {
      icon: 'scissors',
      disabled: !request.canCut,
      shortcut: shortcut('CmdOrCtrl+X'),
    })
    .item(PageMenuCommand.Copy, 'Copy', {
      icon: 'copy',
      disabled: !request.canCopy,
      shortcut: shortcut('CmdOrCtrl+C'),
    })
    .item(PageMenuCommand.Paste, 'Paste', {
      icon: 'clipboard',
      disabled: !request.canPaste,
      shortcut: shortcut('CmdOrCtrl+V'),
    })
    .item(PageMenuCommand.PasteAndMatchStyle, 'Paste and Match Style', {
      disabled: !request.canPaste,
      shortcut: shortcut('CmdOrCtrl+Shift+Alt+V'),
    })
    .separator()
    .item(PageMenuCommand.SelectAll, 'Select All', {
      disabled: !request.canSelectAll,
      shortcut: shortcut('CmdOrCtrl+A'),
    });
}
