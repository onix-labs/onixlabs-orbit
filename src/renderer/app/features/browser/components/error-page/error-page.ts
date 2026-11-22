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
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import type { PageError } from '@shared/browser/page-error';
import { PageErrorKind } from '@shared/browser/page-error-kind';

import { describePageError } from './describe-page-error';
import type { PageErrorText } from './page-error-text';

/**
 * Why a page didn't load, drawn by Orbit in the page's place (never written into the page). A
 * certificate error offers no way past it.
 */
@Component({
  selector: 'app-error-page',
  imports: [Button, Icon],
  templateUrl: './error-page.html',
  styleUrl: './error-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorPage {
  public readonly error: InputSignal<PageError> = input.required<PageError>();
  public readonly retry: OutputEmitterRef<void> = output();

  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly text: Signal<PageErrorText> = computed<PageErrorText>((): PageErrorText => {
    const error: PageError = this.error();
    let host: string = error.url;
    try {
      host = new URL(error.url).hostname;
    } catch {
      // Not an address; name it as it is.
    }
    return describePageError(error.kind, host);
  });
  protected readonly retryLabel: Signal<string> = computed<string>((): string =>
    this.error().kind === PageErrorKind.Crashed ? 'Reload' : 'Try again',
  );
  protected readonly canRetry: Signal<boolean> = computed<boolean>(
    (): boolean => this.error().kind !== PageErrorKind.Certificate,
  );
}
