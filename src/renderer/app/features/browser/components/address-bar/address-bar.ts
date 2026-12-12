import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
  signal,
  viewChild,
  type WritableSignal,
} from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AttachedItem } from '@shared/ai/attached-item';
import { ShellCommand } from '@shared/browser/shell-command';
import type { ShellCommandEvent } from '@shared/browser/shell-command-event';
import { TabCommand } from '@shared/browser/tab-command';
import type { TabState } from '@shared/browser/tab-state';
import type { PopupAnchor } from '@shared/popups/popup-anchor';
import type { Suggestion } from '@shared/popups/suggestion';

import { AssistantLauncher } from '../../../../shared/ui/assistant-launcher/assistant-launcher';
import { anchorOf } from '../../services/anchor-of';
import { attachedPage } from '../../services/attached-page';
import { BrowserStore } from '../../services/browser-store';
import { shortAddress } from '../../services/short-address';
import type { AddressFormControls } from './address-form-controls';

/**
 * Back, forward, reload, the address of the active tab, the star and the browser's menu. Shows the
 * page's address unless the user is typing; while they type, suggestions appear under it in a
 * pop-up over the page, and the arrow keys move through them without leaving the field.
 */
@Component({
  selector: 'app-address-bar',
  imports: [AssistantLauncher, ReactiveFormsModule, Button, Icon],
  templateUrl: './address-bar.html',
  styleUrl: './address-bar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddressBar {
  protected readonly assistantPart: OrbitPartName = OrbitPartName.Browser;
  public readonly tab: InputSignal<TabState | undefined> = input<TabState | undefined>(undefined);
  /** The page on screen, which the Ask button attaches to the question. */
  protected readonly openPage: Signal<AttachedItem | undefined> = computed<AttachedItem | undefined>(
    (): AttachedItem | undefined => attachedPage(this.tab()),
  );
  public readonly isBookmarked: InputSignal<boolean> = input<boolean>(false);
  public readonly isSidePanelOpen: InputSignal<boolean> = input<boolean>(false);
  /** Whether reader view is showing the tab's article. */
  public readonly isReaderOpen: InputSignal<boolean> = input<boolean>(false);
  /** Reader view on or off, for a page that looks like an article. */
  public readonly toggleReader: OutputEmitterRef<void> = output();
  public readonly navigate: OutputEmitterRef<string> = output<string>();
  public readonly runCommand: OutputEmitterRef<TabCommand> = output<TabCommand>();
  public readonly openMenu: OutputEmitterRef<PopupAnchor> = output<PopupAnchor>();
  /** The shield: what was blocked on the page, and blocking on or off for its site. */
  public readonly openShield: OutputEmitterRef<PopupAnchor> = output<PopupAnchor>();
  /** The padlock: the connection and the site's cookies. */
  public readonly openSiteMenu: OutputEmitterRef<PopupAnchor> = output<PopupAnchor>();
  public readonly editBookmark: OutputEmitterRef<PopupAnchor> = output<PopupAnchor>();
  public readonly toggleSidePanel: OutputEmitterRef<void> = output();

  protected readonly commands: typeof TabCommand = TabCommand;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly form: FormGroup<AddressFormControls>;
  protected readonly isWebPage: Signal<boolean> = computed<boolean>((): boolean => {
    const tab: TabState | undefined = this.tab();
    return tab !== undefined && tab.internalPage === undefined && tab.error === undefined;
  });
  protected readonly blockedLabel: Signal<string> = computed<string>((): string => {
    const count: number = this.tab()?.blockedCount ?? 0;
    return count === 0
      ? 'Ad and tracker blocking'
      : `${String(count)} ${count === 1 ? 'ad or tracker' : 'ads and trackers'} blocked on this page`;
  });
  protected readonly isSecure: Signal<boolean> = computed<boolean>(
    (): boolean => this.tab()?.url.startsWith('https://') === true,
  );
  protected readonly siteIcon: Signal<string> = computed<string>((): string => {
    const tab: TabState | undefined = this.tab();
    if (tab?.internalPage !== undefined) {
      return 'planet';
    }
    return tab?.url.startsWith('https://') === true ? 'lock' : 'lock-open-off';
  });
  private readonly isEditing: WritableSignal<boolean> = signal<boolean>(false);
  private readonly isFocused: WritableSignal<boolean> = signal<boolean>(false);
  /** Set between the field taking focus and the mouse's release, so the click keeps the selection. */
  private isSelectingOnFocus: boolean = false;
  /**
   * While the field isn't being edited, a web page's address shows as its site alone; the field
   * keeps the full address underneath (for copying, screen readers and editing). Undefined when the
   * full text shows.
   */
  protected readonly shortForm: Signal<string | undefined> = computed<string | undefined>((): string | undefined => {
    const tab: TabState | undefined = this.tab();
    if (this.isFocused() || this.isEditing() || tab === undefined || !this.isWebPage()) {
      return undefined;
    }
    const short: string = shortAddress(tab.url);
    return short === '' || short === tab.url ? undefined : short;
  });
  private readonly field: Signal<ElementRef<HTMLInputElement> | undefined> =
    viewChild<ElementRef<HTMLInputElement>>('field');
  private suggestions: ReadonlyArray<Suggestion> = [];
  private selectedIndex: number = -1;
  private typed: string = '';
  /** The address filled in as the user typed, if any. */
  private completion: Suggestion | undefined = undefined;
  /** Counts what is typed, so only the latest key's suggestions fill anything in. */
  private inputs: number = 0;

  public constructor(
    formBuilder: NonNullableFormBuilder,
    private readonly store: BrowserStore,
  ) {
    this.form = formBuilder.group<AddressFormControls>({ address: formBuilder.control<string>('') });
    // The form control lives outside the signal graph, so the page's address is copied into it.
    effect((): void => {
      const tab: TabState | undefined = this.tab();
      const url: string = tab?.internalPage === undefined ? (tab?.url ?? '') : '';
      if (!this.isEditing()) {
        this.form.controls.address.setValue(url);
      }
    });
    effect((): void => {
      const event: ShellCommandEvent | undefined = store.command();
      if (event?.command === ShellCommand.FocusAddress) {
        this.field()?.nativeElement.focus();
        this.field()?.nativeElement.select();
      }
    });
    effect((): void => {
      const suggestion: Suggestion | undefined = store.chosenSuggestion();
      if (suggestion !== undefined) {
        this.choose(suggestion);
      }
    });
  }

  protected startEditing(): void {
    this.isFocused.set(true);
    this.isEditing.set(true);
    this.isSelectingOnFocus = true;
    this.field()?.nativeElement.select();
  }

  // The click that focused the field would otherwise drop the whole-address selection on release.
  protected onMouseUp(event: MouseEvent): void {
    if (this.isSelectingOnFocus) {
      event.preventDefault();
      this.isSelectingOnFocus = false;
    }
  }

  protected stopEditing(): void {
    this.isEditing.set(false);
    this.closeSuggestions();
    const tab: TabState | undefined = this.tab();
    this.form.controls.address.setValue(tab?.internalPage === undefined ? (tab?.url ?? '') : '');
    this.field()?.nativeElement.blur();
  }

  protected onBlur(): void {
    this.closeSuggestions();
    this.isFocused.set(false);
    this.isSelectingOnFocus = false;
    // Left untouched, the field goes back to showing the site; typed text stays as typed.
    if (this.form.controls.address.value === this.tab()?.url) {
      this.isEditing.set(false);
    }
  }

  protected async onInput(event?: Event): Promise<void> {
    this.isEditing.set(true);
    this.typed = this.form.controls.address.value;
    this.selectedIndex = -1;
    this.completion = undefined;
    const sequence: number = ++this.inputs;
    await this.refresh();
    // Typing (never deleting) fills in the rest of an address the user has been to, selected, so
    // the next key replaces it and Backspace takes it away. Only for the latest key: suggestions
    // for an earlier one may arrive after it.
    const isTyping: boolean = !(event instanceof InputEvent) || event.inputType.startsWith('insert');
    if (isTyping && sequence === this.inputs) {
      this.complete();
    }
  }

  protected onContextMenu(event: MouseEvent): void {
    event.preventDefault();
    const element: HTMLInputElement | undefined = this.field()?.nativeElement;
    void this.store.showAddressMenu(element !== undefined && element.selectionStart !== element.selectionEnd);
  }

  protected async onArrow(event: Event, step: number): Promise<void> {
    if (this.suggestions.length === 0) {
      return;
    }
    event.preventDefault();
    const last: number = this.suggestions.length - 1;
    const next: number = this.selectedIndex + step;
    this.selectedIndex = next < -1 ? last : next > last ? -1 : next;
    this.form.controls.address.setValue(this.suggestions[this.selectedIndex]?.url ?? this.typed);
    await this.refresh();
  }

  protected submit(): void {
    const chosen: Suggestion | undefined = this.suggestions[this.selectedIndex];
    const completion: Suggestion | undefined = this.completion;
    if (chosen !== undefined) {
      this.choose(chosen);
    } else if (completion?.inline !== undefined && this.form.controls.address.value === completion.inline) {
      this.go(completion.url);
    } else {
      this.go(this.form.controls.address.value.trim());
    }
  }

  // An address already open in another tab switches to it; anything else goes where it says.
  private choose(suggestion: Suggestion): void {
    if (suggestion.tabId === undefined) {
      this.go(suggestion.url);
      return;
    }
    this.closeSuggestions();
    this.isEditing.set(false);
    void this.store.activate(suggestion.tabId);
    this.field()?.nativeElement.blur();
  }

  private complete(): void {
    const first: Suggestion | undefined = this.suggestions[0];
    const element: HTMLInputElement | undefined = this.field()?.nativeElement;
    const inline: string | undefined = first?.inline;
    if (
      element === undefined ||
      inline === undefined ||
      this.form.controls.address.value !== this.typed ||
      !inline.toLowerCase().startsWith(this.typed.toLowerCase())
    ) {
      return;
    }
    this.completion = first;
    this.form.controls.address.setValue(inline);
    element.setSelectionRange(this.typed.length, inline.length);
  }

  protected menu(event: Event): void {
    if (event.currentTarget instanceof Element) {
      this.openMenu.emit(anchorOf(event.currentTarget));
    }
  }

  protected padlock(event: Event): void {
    if (event.currentTarget instanceof Element) {
      this.openSiteMenu.emit(anchorOf(event.currentTarget));
    }
  }

  protected shield(event: Event): void {
    if (event.currentTarget instanceof Element) {
      this.openShield.emit(anchorOf(event.currentTarget));
    }
  }

  protected star(event: Event): void {
    if (event.currentTarget instanceof Element) {
      this.editBookmark.emit(anchorOf(event.currentTarget));
    }
  }

  private go(address: string): void {
    this.closeSuggestions();
    this.isEditing.set(false);
    if (address !== '') {
      this.navigate.emit(address);
    }
    this.field()?.nativeElement.blur();
  }

  private async refresh(): Promise<void> {
    const element: HTMLInputElement | undefined = this.field()?.nativeElement;
    if (element === undefined) {
      return;
    }
    this.suggestions = await this.store.suggest(this.typed, anchorOf(element), this.selectedIndex);
  }

  private closeSuggestions(): void {
    if (this.suggestions.length > 0 || this.typed !== '') {
      void this.store.hideSuggestions();
    }
    this.suggestions = [];
    this.selectedIndex = -1;
    this.typed = '';
    this.completion = undefined;
  }
}
