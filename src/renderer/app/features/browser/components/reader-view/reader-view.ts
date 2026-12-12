import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import { ReaderFont, type ReaderStyle, ReaderTheme } from '@shared/browser/reader-style';
import { ArticleBlockKind, type PageArticle } from '@shared/web/page-article';

/**
 * Reader view: a page's article as clean text on an Orbit page, in the font, size and colours
 * the user picks. The article arrives as plain-text blocks, shown as text (never as HTML), so
 * nothing of the page can run here.
 */
@Component({
  selector: 'app-reader-view',
  imports: [Button, Icon],
  templateUrl: './reader-view.html',
  styleUrl: './reader-view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReaderView {
  public readonly article: InputSignal<PageArticle> = input.required<PageArticle>();
  public readonly style: InputSignal<ReaderStyle> = input.required<ReaderStyle>();
  public readonly host: InputSignal<string> = input<string>('');
  public readonly styleChange: OutputEmitterRef<ReaderStyle> = output<ReaderStyle>();
  /** Translate Page, for an article in another language. */
  public readonly translate: OutputEmitterRef<void> = output();
  public readonly closed: OutputEmitterRef<void> = output();

  protected readonly kinds: typeof ArticleBlockKind = ArticleBlockKind;
  protected readonly fonts: typeof ReaderFont = ReaderFont;
  protected readonly themes: ReadonlyArray<{ readonly theme: ReaderTheme; readonly label: string }> = [
    { theme: ReaderTheme.Auto, label: 'Match Orbit' },
    { theme: ReaderTheme.Light, label: 'Light' },
    { theme: ReaderTheme.Sepia, label: 'Sepia' },
    { theme: ReaderTheme.Dark, label: 'Dark' },
  ];
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly classes: Signal<string> = computed<string>((): string => {
    const style: ReaderStyle = this.style();
    return `reader reader--${style.theme} reader--${style.font} reader--size-${String(style.size)}`;
  });

  protected smaller(): void {
    this.change({ size: Math.max(1, this.style().size - 1) });
  }

  protected larger(): void {
    this.change({ size: Math.min(5, this.style().size + 1) });
  }

  protected setFont(font: ReaderFont): void {
    this.change({ font });
  }

  protected setTheme(theme: ReaderTheme): void {
    this.change({ theme });
  }

  private change(change: Partial<ReaderStyle>): void {
    this.styleChange.emit({ ...this.style(), ...change });
  }
}
