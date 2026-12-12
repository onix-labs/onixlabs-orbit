import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  type InputSignalWithTransform,
  output,
  type OutputEmitterRef,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import { SegmentedControl } from '@pebble/components/segmented-control/segmented-control';
import type { SegmentedOption } from '@pebble/components/segmented-control/segmented-option';
import { Tooltip } from '@pebble/components/tooltip/tooltip';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';

import { AssistantLauncher } from '../../../../shared/ui/assistant-launcher/assistant-launcher';
import { viewOptions } from './view-options';

const views: ReadonlySet<string> = new Set<string>(Object.values(CalendarViewKind));

function isView(value: string): value is CalendarViewKind {
  return views.has(value);
}

/**
 * Today, back and forward, the range being shown, the choice of view, and printing it.
 */
@Component({
  selector: 'app-calendar-toolbar',
  imports: [AssistantLauncher, Button, Icon, SegmentedControl, Tooltip],
  templateUrl: './calendar-toolbar.html',
  styleUrl: './calendar-toolbar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalendarToolbar {
  protected readonly assistantPart: OrbitPartName = OrbitPartName.Calendar;
  public readonly title: InputSignal<string> = input.required<string>();
  public readonly view: InputSignal<CalendarViewKind> = input.required<CalendarViewKind>();
  public readonly isSyncing: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly today: OutputEmitterRef<void> = output();
  public readonly previous: OutputEmitterRef<void> = output();
  public readonly next: OutputEmitterRef<void> = output();
  public readonly viewChange: OutputEmitterRef<CalendarViewKind> = output<CalendarViewKind>();
  public readonly openSettings: OutputEmitterRef<void> = output();
  public readonly sync: OutputEmitterRef<void> = output();
  public readonly print: OutputEmitterRef<void> = output();
  public readonly savePdf: OutputEmitterRef<void> = output();

  protected readonly options: ReadonlyArray<SegmentedOption> = viewOptions;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;

  protected choose(value: string): void {
    if (isView(value)) {
      this.viewChange.emit(value);
    }
  }
}
