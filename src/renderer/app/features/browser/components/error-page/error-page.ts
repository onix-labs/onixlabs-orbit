import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
  signal,
  type WritableSignal,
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
  /**
   * The user chose to carry on past a certificate error the page allows passing, or to a site with
   * no secure connection.
   */
  public readonly proceed: OutputEmitterRef<void> = output();

  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly danger: ButtonVariant = ButtonVariant.Danger;
  protected readonly isCertificateShown: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly host: Signal<string> = computed<string>((): string => hostOf(this.error().url));
  protected readonly text: Signal<PageErrorText> = computed<PageErrorText>((): PageErrorText => {
    return describePageError(this.error().kind, this.host());
  });
  protected readonly retryLabel: Signal<string> = computed<string>((): string =>
    this.error().kind === PageErrorKind.Crashed ? 'Reload' : 'Try again',
  );
  protected readonly canRetry: Signal<boolean> = computed<boolean>(
    (): boolean => this.error().kind !== PageErrorKind.Certificate,
  );
  protected readonly isNotSecure: Signal<boolean> = computed<boolean>(
    (): boolean => this.error().kind === PageErrorKind.NotSecure,
  );

  protected toggleCertificate(): void {
    this.isCertificateShown.update((isShown: boolean): boolean => !isShown);
  }

  protected dateOf(seconds: number): string {
    return new Date(seconds * 1000).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  }
}

// The site's name, or the address as it is when it isn't one.
function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}
