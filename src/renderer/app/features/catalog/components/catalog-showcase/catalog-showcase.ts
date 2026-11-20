import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal, type Signal, type WritableSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  type AbstractControl,
  type FormControl,
  type ValidationErrors,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Avatar } from '@pebble/components/avatar/avatar';
import { AvatarSize } from '@pebble/components/avatar/avatar-size';
import { Badge } from '@pebble/components/badge/badge';
import { Breadcrumb } from '@pebble/components/breadcrumb/breadcrumb';
import type { BreadcrumbItem } from '@pebble/components/breadcrumb/breadcrumb-item';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Card } from '@pebble/components/card/card';
import { Checkbox } from '@pebble/components/checkbox/checkbox';
import { Chip } from '@pebble/components/chip/chip';
import { Divider } from '@pebble/components/divider/divider';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import { FormField } from '@pebble/components/form-field/form-field';
import { Icon } from '@pebble/components/icon/icon';
import { Kbd } from '@pebble/components/kbd/kbd';
import { List } from '@pebble/components/list/list';
import { ListItem } from '@pebble/components/list-item/list-item';
import { Menu } from '@pebble/components/menu/menu';
import { MenuDivider } from '@pebble/components/menu-divider/menu-divider';
import { MenuHeader } from '@pebble/components/menu-header/menu-header';
import { MenuItem } from '@pebble/components/menu-item/menu-item';
import { MenuTrigger } from '@pebble/components/menu-trigger/menu-trigger';
import { NavItem } from '@pebble/components/nav-item/nav-item';
import { Notice } from '@pebble/components/notice/notice';
import { Offcanvas } from '@pebble/components/offcanvas/offcanvas';
import { Popover } from '@pebble/components/popover/popover';
import { PopoverTrigger } from '@pebble/components/popover-trigger/popover-trigger';
import { ProgressBar } from '@pebble/components/progress-bar/progress-bar';
import { RadioGroup } from '@pebble/components/radio-group/radio-group';
import { Range } from '@pebble/components/range/range';
import { SegmentedControl } from '@pebble/components/segmented-control/segmented-control';
import type { SegmentedOption } from '@pebble/components/segmented-control/segmented-option';
import { Select } from '@pebble/components/select/select';
import { Skeleton } from '@pebble/components/skeleton/skeleton';
import { SkeletonShape } from '@pebble/components/skeleton/skeleton-shape';
import { Spinner } from '@pebble/components/spinner/spinner';
import { SplitPane } from '@pebble/components/split-pane/split-pane';
import { Stat } from '@pebble/components/stat/stat';
import { Switch } from '@pebble/components/switch/switch';
import { Tab } from '@pebble/components/tab/tab';
import { Tabs } from '@pebble/components/tabs/tabs';
import { TextArea } from '@pebble/components/text-area/text-area';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import { Toolbar } from '@pebble/components/toolbar/toolbar';
import { Tooltip } from '@pebble/components/tooltip/tooltip';
import { Intent } from '@pebble/core/intent';
import { nextId } from '@pebble/core/next-id';
import { Orientation } from '@pebble/core/orientation';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import { firstValueFrom, map } from 'rxjs';

import { CatalogSampleDialog } from '../catalog-sample-dialog/catalog-sample-dialog';
import type { CatalogFormControls } from './catalog-form-controls';
import type { CatalogMail } from './catalog-mail';
import type { CatalogSampleSet } from './catalog-sample-set';
import { catalogSamples } from './catalog-samples';

/**
 * One column of the catalog: every Pebble building block, in whatever palette its parent sets.
 */
@Component({
  selector: 'app-catalog-showcase',
  imports: [
    JsonPipe,
    ReactiveFormsModule,
    Avatar,
    Badge,
    Breadcrumb,
    Button,
    Card,
    Checkbox,
    Chip,
    Divider,
    EmptyState,
    FormField,
    Icon,
    Kbd,
    List,
    ListItem,
    Menu,
    MenuDivider,
    MenuHeader,
    MenuItem,
    MenuTrigger,
    NavItem,
    Notice,
    Offcanvas,
    Popover,
    PopoverTrigger,
    ProgressBar,
    RadioGroup,
    Range,
    SegmentedControl,
    Select,
    Skeleton,
    Spinner,
    SplitPane,
    Stat,
    Switch,
    Tab,
    Tabs,
    TextArea,
    TextField,
    Toolbar,
    Tooltip,
  ],
  templateUrl: './catalog-showcase.html',
  styleUrl: './catalog-showcase.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogShowcase {
  protected readonly samples: CatalogSampleSet = catalogSamples;
  protected readonly intents: ReadonlyArray<Intent> = [
    Intent.Neutral,
    Intent.Primary,
    Intent.Success,
    Intent.Warning,
    Intent.Danger,
    Intent.Info,
  ];
  protected readonly variants: typeof ButtonVariant = ButtonVariant;
  protected readonly sizes: typeof ButtonSize = ButtonSize;
  protected readonly intent: typeof Intent = Intent;
  protected readonly fieldType: typeof TextFieldType = TextFieldType;
  protected readonly avatarSize: typeof AvatarSize = AvatarSize;
  protected readonly skeletonShape: typeof SkeletonShape = SkeletonShape;
  protected readonly orientation: typeof Orientation = Orientation;
  protected readonly densities: ReadonlyArray<SegmentedOption> = [
    { value: 'compact', label: 'Compact' },
    { value: 'cosy', label: 'Cosy', icon: 'layout-list' },
  ];

  protected readonly colourId: string = nextId('catalog-tag-colour');
  protected readonly form: FormGroup<CatalogFormControls>;
  protected readonly formValue: Signal<unknown>;
  protected readonly emailError: Signal<string | undefined>;

  protected readonly density: WritableSignal<string> = signal<string>('cosy');
  protected readonly openMail: WritableSignal<string> = signal<string>('1');
  protected readonly section: WritableSignal<string> = signal<string>('general');
  protected readonly tags: WritableSignal<ReadonlyArray<string>> = signal<ReadonlyArray<string>>([
    'Work',
    'Travel',
    'Receipts',
  ]);
  protected readonly unreadOnly: WritableSignal<boolean> = signal<boolean>(true);
  protected readonly noticeShown: WritableSignal<boolean> = signal<boolean>(true);
  protected readonly sheetOpen: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly paneSizes: WritableSignal<ReadonlyArray<number>> = signal<ReadonlyArray<number>>([140, 200]);
  protected readonly lastEvent: WritableSignal<string> = signal<string>('Nothing yet.');

  public constructor(
    formBuilder: NonNullableFormBuilder,
    private readonly toasts: PebbleToasts,
    private readonly confirm: PebbleConfirm,
    private readonly dialogs: PebbleDialog,
  ) {
    this.form = formBuilder.group<CatalogFormControls>({
      name: formBuilder.control<string>('Ada Lovelace'),
      email: formBuilder.control<string>('', [
        (control: AbstractControl): ValidationErrors | null => Validators.required(control),
        (control: AbstractControl): ValidationErrors | null => Validators.email(control),
      ]),
      password: formBuilder.control<string>(''),
      search: formBuilder.control<string>(''),
      signature: formBuilder.control<string>('Sent from Orbit'),
      account: formBuilder.control<string>('work'),
      remember: formBuilder.control<boolean>(true),
      blockTrackers: formBuilder.control<boolean>(false),
      readingPane: formBuilder.control<string>('right'),
      zoom: formBuilder.control<number>(100),
    });
    this.formValue = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
    this.emailError = toSignal(
      this.form.controls.email.events.pipe(map((): string | undefined => this.describeEmail())),
      { initialValue: undefined },
    );
  }

  protected removeTag(tag: string): void {
    this.tags.update((tags: ReadonlyArray<string>): ReadonlyArray<string> =>
      tags.filter((candidate: string): boolean => candidate !== tag),
    );
  }

  protected open(mail: CatalogMail): void {
    this.openMail.set(mail.id);
  }

  protected navigate(item: BreadcrumbItem): void {
    this.lastEvent.set(`Went to ${item.label}.`);
  }

  protected act(action: string): void {
    this.lastEvent.set(`${action}.`);
  }

  protected showToast(intent: Intent): void {
    if (intent === Intent.Neutral) {
      this.toasts.show('Note deleted', intent, {
        label: 'Undo',
        run: (): void => {
          this.lastEvent.set('Undid the delete.');
        },
      });
    } else {
      this.toasts.show(`A ${intent} toast`, intent);
    }
  }

  protected async askToConfirm(): Promise<void> {
    const confirmed: boolean = await this.confirm.ask({
      heading: 'Delete this note?',
      message: 'It will be gone from every device, and cannot be recovered.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    this.lastEvent.set(confirmed ? 'Confirmed.' : 'Cancelled.');
  }

  protected async openDialog(): Promise<void> {
    const name: string | undefined = await firstValueFrom(
      this.dialogs.open<string, undefined, CatalogSampleDialog>(CatalogSampleDialog, { label: 'Add a calendar' })
        .closed,
    );
    this.lastEvent.set(name === undefined ? 'Closed the dialog.' : `Added "${name}".`);
  }

  private describeEmail(): string | undefined {
    const email: FormControl<string> = this.form.controls.email;
    if (!email.touched || email.valid) {
      return undefined;
    }
    return email.hasError('required') ? 'Enter an email address.' : 'That is not an email address.';
  }
}
