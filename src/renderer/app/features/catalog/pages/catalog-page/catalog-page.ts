import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ScrollArea } from '@pebble/components/scroll-area/scroll-area';

import { CatalogShowcase } from '../../components/catalog-showcase/catalog-showcase';

/**
 * Every Pebble building block, side by side in the light and the dark palette, for checking the
 * look. Dialogs, menus, popovers, tooltips and toasts open over the window, so they follow the
 * window's own colour scheme rather than their column's.
 */
@Component({
  selector: 'app-catalog-page',
  imports: [CatalogShowcase, ScrollArea],
  templateUrl: './catalog-page.html',
  styleUrl: './catalog-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogPage {}
