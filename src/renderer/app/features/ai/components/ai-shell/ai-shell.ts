import { ChangeDetectionStrategy, Component } from '@angular/core';

import { AiNav } from '../ai-nav/ai-nav';

/**
 * The assistant's two tiles: the navigation (and anything a page adds beneath it, marked
 * `aiShellSide`) on the left, and the current page on the right.
 */
@Component({
  selector: 'app-ai-shell',
  imports: [AiNav],
  templateUrl: './ai-shell.html',
  styleUrl: './ai-shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AiShell {}
