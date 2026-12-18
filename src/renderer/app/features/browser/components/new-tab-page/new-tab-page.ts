import type { TopSite } from '@shared/ipc/contracts/list-top-sites-contract';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
  viewChild,
} from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Icon } from '@pebble/components/icon/icon';
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { Bookmarks } from '@shared/browser/bookmarks';

import { webHostOf } from '../../services/web-host-of';
import type { SearchFormControls } from './search-form-controls';

const mostShown: number = 12;

/**
 * Orbit's new tab page: a search box, and the bookmarks to go to in one click. Drawn by Orbit in the
 * tab's place, so no website is involved until the user goes somewhere.
 */
@Component({
  selector: 'app-new-tab-page',
  imports: [ReactiveFormsModule, Icon],
  templateUrl: './new-tab-page.html',
  styleUrl: './new-tab-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewTabPage {
  public readonly bookmarks: InputSignal<Bookmarks> = input.required<Bookmarks>();
  /** The pages visited most, shown under the bookmarks. */
  public readonly topSites: InputSignal<ReadonlyArray<TopSite>> = input<ReadonlyArray<TopSite>>([]);
  /** Site icons by host, for each tile to show its site's. */
  public readonly icons: InputSignal<ReadonlyMap<string, string>> = input<ReadonlyMap<string, string>>(
    new Map<string, string>(),
  );
  public readonly navigate: OutputEmitterRef<string> = output<string>();

  protected readonly form: FormGroup<SearchFormControls>;
  protected readonly shortcuts: Signal<ReadonlyArray<BookmarkNode>> = computed<ReadonlyArray<BookmarkNode>>(
    (): ReadonlyArray<BookmarkNode> =>
      [...this.bookmarks().bar.children, ...this.bookmarks().other.children]
        .filter((node: BookmarkNode): boolean => node.kind === BookmarkKind.Bookmark)
        .slice(0, mostShown),
  );
  private readonly field: Signal<ElementRef<HTMLInputElement> | undefined> =
    viewChild<ElementRef<HTMLInputElement>>('field');

  public constructor(formBuilder: NonNullableFormBuilder) {
    this.form = formBuilder.group<SearchFormControls>({ query: formBuilder.control<string>('') });
    // The search box takes the keyboard, unless the user is already typing somewhere: they may have
    // gone to the address bar while the tab opened, and their next keys belong there.
    afterNextRender((): void => {
      if (!isTypingIn(document.activeElement)) {
        this.field()?.nativeElement.focus();
      }
    });
  }

  protected search(): void {
    const query: string = this.form.controls.query.value.trim();
    if (query !== '') {
      this.navigate.emit(query);
    }
  }

  /** The kept icon of a page's site, if there is one. */
  protected iconOf(url: string | undefined): string | undefined {
    const host: string | undefined = url === undefined ? undefined : webHostOf(url);
    return host === undefined ? undefined : this.icons().get(host);
  }

  protected hostOf(url: string | undefined): string {
    try {
      return new URL(url ?? '').hostname;
    } catch {
      return '';
    }
  }
}

// Whether an element is somewhere the user types: a text field, a text area or editable content.
function isTypingIn(element: Element | null): boolean {
  return (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    (element instanceof HTMLElement && element.isContentEditable)
  );
}
