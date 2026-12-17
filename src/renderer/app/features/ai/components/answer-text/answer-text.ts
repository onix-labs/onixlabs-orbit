import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  type Signal,
  ViewEncapsulation,
} from '@angular/core';
import type { SafeHtml } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { Intent } from '@pebble/core/intent';
import { PebbleToasts } from '@pebble/services/pebble-toasts';

import { AppPath } from '../../../../app-path';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { AnswerHtml } from '../../services/answer-html';

/**
 * An agent's answer, formatted from its Markdown: headings, lists, tables, links and coloured code
 * with a copy button. Links open in a new tab of Orbit's browser, and email addresses start a new
 * message in Orbit's mail. Not encapsulated: the rendered
 * HTML carries no Angular attributes, so its styles are scoped by the `.answer-text` class instead.
 */
@Component({
  selector: 'app-answer-text',
  templateUrl: './answer-text.html',
  styleUrl: './answer-text.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'answer-text',
    '(click)': 'onClick($event)',
    '(keydown.enter)': 'onClick($event)',
  },
})
export class AnswerText {
  public readonly text: InputSignal<string> = input.required<string>();

  protected readonly html: Signal<SafeHtml>;

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly router: Router,
    private readonly toasts: PebbleToasts,
    renderer: AnswerHtml,
  ) {
    this.html = computed<SafeHtml>((): SafeHtml => renderer.render(this.text()));
  }

  protected async onClick(event: Event): Promise<void> {
    const target: EventTarget | null = event.target;
    if (!(target instanceof Element)) {
      return;
    }
    const copy: Element | null = target.closest('[data-copy-code]');
    if (copy !== null) {
      event.preventDefault();
      const code: string = copy.closest('.answer-code')?.querySelector('pre')?.textContent ?? '';
      await this.bridge.app.copyText({ text: code });
      this.toasts.show('Copied the code.', Intent.Success);
      return;
    }
    const link: Element | null = target.closest('[data-orbit-href]');
    if (link !== null) {
      event.preventDefault();
      await this.bridge.browser.newTab({ input: link.getAttribute('data-orbit-href') ?? '' });
      await this.router.navigate(['/', AppPath.Browser]);
      return;
    }
    // Mail starts a new message from `compose=new` and `mailto=`, as for a link in a web page.
    const mail: Element | null = target.closest('[data-orbit-mailto]');
    if (mail !== null) {
      event.preventDefault();
      await this.router.navigate(['/', AppPath.Mail], {
        queryParams: { compose: 'new', mailto: mail.getAttribute('data-orbit-mailto') ?? '' },
      });
    }
  }
}
