import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Avatar } from '@pebble/components/avatar/avatar';
import { AvatarSize } from '@pebble/components/avatar/avatar-size';
import { Badge } from '@pebble/components/badge/badge';
import { Intent } from '@pebble/core/intent';
import type { DockAppState } from '@shared/dock/dock-app-state';

/**
 * A docked app's icon (or its initials, until the site sends one), with its unread count: a number
 * when the site gives one, a dot when it only says something is unread. Muted apps' counts are grey.
 */
@Component({
  selector: 'app-dock-app-icon',
  imports: [Avatar, Badge],
  templateUrl: './dock-app-icon.html',
  styleUrl: './dock-app-icon.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-size]': 'size()',
  },
})
export class DockAppIcon {
  public readonly app: InputSignal<DockAppState> = input.required<DockAppState>();
  public readonly size: InputSignal<AvatarSize> = input<AvatarSize>(AvatarSize.Small);

  protected readonly countLabel: Signal<string> = computed<string>((): string => {
    const count: number = this.app().unreadCount;
    return count > 99 ? '99+' : String(count);
  });
  protected readonly intent: Signal<Intent> = computed<Intent>((): Intent =>
    this.app().isMuted ? Intent.Neutral : Intent.Notification,
  );
  /** An icon that failed to load: the initials stand in for it. */
  protected readonly failedIcon: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
}
