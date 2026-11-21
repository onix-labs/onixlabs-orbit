import { afterNextRender, Directive, ElementRef } from '@angular/core';

/**
 * Puts the keyboard in the element as soon as it is drawn, selecting a field's text so typing
 * replaces it. For fields that appear because the user asked to type something, such as a rename.
 */
@Directive({ selector: '[appAutoFocus]' })
export class AutoFocus {
  public constructor(element: ElementRef<HTMLElement>) {
    afterNextRender((): void => {
      const target: HTMLElement = element.nativeElement;
      target.focus();
      if (target instanceof HTMLInputElement) {
        target.select();
      }
    });
  }
}
