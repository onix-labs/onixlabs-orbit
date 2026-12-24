import { TemplatePortal } from '@angular/cdk/portal';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  resource,
  type ResourceRef,
  type Signal,
  signal,
  type TemplateRef,
  viewChild,
  ViewContainerRef,
  type WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, type ParamMap, Router, RouterLink } from '@angular/router';
import { Button } from '@pebble/components/button/button';
import { Card } from '@pebble/components/card/card';
import { CloseButton } from '@pebble/components/close-button/close-button';
import { Icon } from '@pebble/components/icon/icon';
import type { SegmentedOption } from '@pebble/components/segmented-control/segmented-option';
import { SegmentedControl } from '@pebble/components/segmented-control/segmented-control';
import { Switch } from '@pebble/components/switch/switch';
import { Tab } from '@pebble/components/tab/tab';
import { Tabs } from '@pebble/components/tabs/tabs';
import { Orientation } from '@pebble/core/orientation';
import type { DownloadSettings } from '@shared/downloads/download-settings';
import type { AppInfo } from '@shared/models/app-info';
import type { ColorScheme } from '@shared/models/color-scheme';
import { isColorScheme } from '@shared/models/is-color-scheme';
import type { OptionalPart } from '@shared/models/optional-part';

import { AppPath } from '../../../../app-path';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { SettingsState } from '../../../../core/settings/settings-state';
import { TitleStripSlot } from '../../../../shell/title-strip-slot';
import { AccountsSettings } from '../../components/accounts-settings/accounts-settings';
import { BackupSettings } from '../../components/backup-settings/backup-settings';
import { ProfileSettings } from '../../components/profile-settings/profile-settings';
import { BrowserSettings } from '../../components/browser-settings/browser-settings';
import { NeoImport } from '../../components/neo-import/neo-import';
import { BlockingSettings } from '../../components/blocking-settings/blocking-settings';
import { PdfSettings } from '../../components/pdf-settings/pdf-settings';
import { SearchShortcuts } from '../../components/search-shortcuts/search-shortcuts';
import { SiteCompatibility } from '../../components/site-compatibility/site-compatibility';
import { QuickAddShortcutSettings } from '../../components/quick-add-shortcut-settings/quick-add-shortcut-settings';
import { TodoSettings } from '../../components/todo-settings/todo-settings';
import { SleepSettings } from '../../components/sleep-settings/sleep-settings';
import { PrivacySettings } from '../../components/privacy-settings/privacy-settings';
import { SpellingSettings } from '../../components/spelling-settings/spelling-settings';
import { PasswordSettings } from '../../components/password-settings/password-settings';
import { OtherBrowserImport } from '../../components/other-browser-import/other-browser-import';
import { ShortcutSettings } from '../../components/shortcut-settings/shortcut-settings';
import { UpdateSettings } from '../../components/update-settings/update-settings';
import type { AssistantLink } from './assistant-link';
import { assistantLinks } from './assistant-links';
import { colorSchemeOptions } from './color-scheme-options';
import type { SidebarPartOption } from './sidebar-part-option';
import { sidebarPartOptions } from './sidebar-part-options';
import { isSettingsSection } from './is-settings-section';
import { SettingsSection } from './settings-section';

/**
 * Orbit's settings, one tab per area: appearance, accounts, the browser, downloads, backup, the
 * assistant and about. Parts with settings of their own (downloads, the assistant, each calendar and list)
 * keep them on their own pages; this page links there rather than repeating them. It takes the whole
 * window: its name and an × in the title strip, the areas down the left and their settings on the
 * right. The × goes back to where the user was.
 */
@Component({
  selector: 'app-settings-page',
  imports: [
    RouterLink,
    Button,
    Card,
    CloseButton,
    Icon,
    SegmentedControl,
    Switch,
    Tab,
    Tabs,
    AccountsSettings,
    BackupSettings,
    BlockingSettings,
    BrowserSettings,
    ProfileSettings,
    NeoImport,
    PdfSettings,
    SearchShortcuts,
    SiteCompatibility,
    TodoSettings,
    QuickAddShortcutSettings,
    SleepSettings,
    PrivacySettings,
    SpellingSettings,
    PasswordSettings,
    OtherBrowserImport,
    ShortcutSettings,
    UpdateSettings,
  ],
  templateUrl: './settings-page.html',
  styleUrl: './settings-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPage {
  protected readonly colorSchemeOptions: ReadonlyArray<SegmentedOption> = colorSchemeOptions;
  protected readonly colorScheme: Signal<ColorScheme>;
  protected readonly pagesFollowTheme: Signal<boolean>;
  protected readonly keepsRunningInMenuBar: Signal<boolean>;
  protected readonly opensAtLogin: Signal<boolean>;
  protected readonly sidebarParts: ReadonlyArray<SidebarPartOption> = sidebarPartOptions;
  protected readonly hiddenParts: Signal<ReadonlyArray<OptionalPart>>;
  protected readonly appInfo: ResourceRef<AppInfo | undefined>;
  protected readonly downloads: ResourceRef<DownloadSettings | undefined>;
  protected readonly sections: typeof SettingsSection = SettingsSection;
  protected readonly section: WritableSignal<string> = signal<string>(SettingsSection.Appearance);
  protected readonly assistantLinks: ReadonlyArray<AssistantLink> = assistantLinks;
  protected readonly assistantPath: AppPath = AppPath.Assistant;
  protected readonly downloadsPath: AppPath = AppPath.Downloads;
  protected readonly setupPath: AppPath = AppPath.Setup;
  protected readonly vertical: Orientation = Orientation.Vertical;
  /** Where the × goes: the page shown before Settings, or the browser when Settings came first. */
  private readonly returnUrl: string;
  private readonly titleBar: Signal<TemplateRef<unknown> | undefined> = viewChild<TemplateRef<unknown>>('titleBar');

  public constructor(
    private readonly settings: SettingsState,
    private readonly router: Router,
    route: ActivatedRoute,
    private readonly bridge: OrbitBridge,
    titleStrip: TitleStripSlot,
    viewContainer: ViewContainerRef,
    destroyRef: DestroyRef,
  ) {
    let portal: TemplatePortal | undefined = undefined;
    afterNextRender((): void => {
      const template: TemplateRef<unknown> | undefined = this.titleBar();
      if (template !== undefined) {
        portal = new TemplatePortal(template, viewContainer);
        titleStrip.claim(portal);
      }
    });
    destroyRef.onDestroy((): void => {
      if (portal !== undefined) {
        titleStrip.release(portal);
      }
    });
    const before: string | undefined = router.currentNavigation()?.previousNavigation?.finalUrl?.toString();
    this.returnUrl = before === undefined || before.startsWith(`/${AppPath.Settings}`) ? `/${AppPath.Browser}` : before;
    this.colorScheme = settings.colorScheme;
    this.pagesFollowTheme = computed<boolean>((): boolean => settings.settings().pagesFollowTheme);
    this.keepsRunningInMenuBar = computed<boolean>((): boolean => settings.settings().keepsRunningInMenuBar);
    this.opensAtLogin = computed<boolean>((): boolean => settings.settings().opensAtLogin);
    this.hiddenParts = computed<ReadonlyArray<OptionalPart>>(
      (): ReadonlyArray<OptionalPart> => settings.settings().hiddenParts,
    );
    this.appInfo = resource<AppInfo, undefined>({ loader: async (): Promise<AppInfo> => bridge.app.getInfo() });
    this.downloads = resource<DownloadSettings, undefined>({
      loader: async (): Promise<DownloadSettings> => bridge.downloads.getSettings(),
    });
    route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params: ParamMap): void => {
      const section: string | null = params.get('section');
      if (section !== null && isSettingsSection(section)) {
        this.section.set(section);
      }
    });
  }

  protected async close(): Promise<void> {
    await this.router.navigateByUrl(this.returnUrl);
  }

  protected async showLicences(): Promise<void> {
    await this.bridge.app.showLicences();
  }

  protected choose(section: string): void {
    this.section.set(section);
    void this.router.navigate([], { queryParams: { section }, replaceUrl: true });
  }

  protected async setPartShown(part: OptionalPart, isShown: boolean): Promise<void> {
    const others: ReadonlyArray<OptionalPart> = this.hiddenParts().filter(
      (hidden: OptionalPart): boolean => hidden !== part,
    );
    await this.settings.update({ hiddenParts: isShown ? others : [...others, part] });
  }

  protected async setPagesFollowTheme(value: boolean): Promise<void> {
    await this.settings.update({ pagesFollowTheme: value });
  }

  protected async setKeepsRunningInMenuBar(value: boolean): Promise<void> {
    await this.settings.update({ keepsRunningInMenuBar: value });
  }

  protected async setOpensAtLogin(value: boolean): Promise<void> {
    await this.settings.update({ opensAtLogin: value });
  }

  protected async chooseColorScheme(value: string): Promise<void> {
    if (isColorScheme(value)) {
      await this.settings.update({ colorScheme: value });
    }
  }
}
