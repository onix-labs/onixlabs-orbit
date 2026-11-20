import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Card } from '@pebble/components/card/card';
import { Icon } from '@pebble/components/icon/icon';

/**
 * The browser: tabs, the address bar and the page. Pages themselves are drawn by the main process
 * in views laid over this component's page area.
 */
@Component({
  selector: 'app-browser-page',
  imports: [Card, Icon],
  templateUrl: './browser-page.html',
  styleUrl: './browser-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BrowserPage {}
