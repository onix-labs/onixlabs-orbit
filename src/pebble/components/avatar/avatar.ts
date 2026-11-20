import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  linkedSignal,
  type Signal,
  type WritableSignal,
} from '@angular/core';

import { AvatarSize } from './avatar-size';
import { initialsOf } from './initials-of';

/**
 * A person or account: their picture, or their initials when there is none (or it fails to load).
 * Announced by name. Projected content (a status badge) is pinned to the bottom-right:
 * `<pebble-avatar name="Ada Lovelace" [src]="photo" />`.
 */
@Component({
  selector: 'pebble-avatar',
  templateUrl: './avatar.html',
  styleUrl: './avatar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'img',
    '[attr.aria-label]': 'name()',
    '[attr.title]': 'name()',
    '[attr.data-size]': 'size()',
  },
})
export class Avatar {
  public readonly name: InputSignal<string> = input.required<string>();
  public readonly src: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly size: InputSignal<AvatarSize> = input<AvatarSize>(AvatarSize.Medium);

  protected readonly initials: Signal<string> = computed<string>((): string => initialsOf(this.name()));
  protected readonly showImage: Signal<boolean> = computed<boolean>(
    (): boolean => Boolean(this.src()) && !this.imageFailed(),
  );
  // A new picture gets a fresh chance to load.
  private readonly imageFailed: WritableSignal<boolean> = linkedSignal<string | undefined, boolean>({
    source: this.src,
    computation: (): boolean => false,
  });

  protected onImageError(): void {
    this.imageFailed.set(true);
  }
}
