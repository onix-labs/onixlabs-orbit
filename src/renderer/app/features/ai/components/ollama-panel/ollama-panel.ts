import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  input,
  type InputSignal,
  type OnInit,
  output,
  type OutputEmitterRef,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Notice } from '@pebble/components/notice/notice';
import { ProgressBar } from '@pebble/components/progress-bar/progress-bar';
import { TextField } from '@pebble/components/text-field/text-field';
import { Intent } from '@pebble/core/intent';
import { OllamaInstallation } from '@shared/ai/ollama-installation';
import type { OllamaModel } from '@shared/ai/ollama-model';
import type { OllamaProgress } from '@shared/ai/ollama-progress';
import type { OllamaStatus } from '@shared/ai/ollama-status';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { formatBytes } from '../../services/format-bytes';

/**
 * Ollama on this computer: whether it runs, installing Orbit's pinned copy, and downloading and
 * deleting models, with progress.
 */
@Component({
  selector: 'app-ollama-panel',
  imports: [Button, Notice, ProgressBar, ReactiveFormsModule, TextField],
  templateUrl: './ollama-panel.html',
  styleUrl: './ollama-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OllamaPanel implements OnInit {
  public readonly hasConnection: InputSignal<boolean> = input<boolean>(false);
  public readonly useAsConnection: OutputEmitterRef<ReadonlyArray<string>> = output<ReadonlyArray<string>>();

  protected readonly status: WritableSignal<OllamaStatus | undefined> = signal<OllamaStatus | undefined>(undefined);
  protected readonly progress: WritableSignal<OllamaProgress | undefined> = signal<OllamaProgress | undefined>(
    undefined,
  );
  protected readonly failure: WritableSignal<string> = signal<string>('');
  protected readonly model: FormControl<string>;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly danger: Intent = Intent.Danger;
  protected readonly info: Intent = Intent.Info;
  protected readonly percent: Signal<number | undefined> = computed<number | undefined>((): number | undefined => {
    const progress: OllamaProgress | undefined = this.progress();
    return progress === undefined || progress.total === 0 ? undefined : (progress.completed / progress.total) * 100;
  });
  protected readonly installedBy: Signal<string> = computed<string>((): string => {
    switch (this.status()?.installation) {
      case OllamaInstallation.System:
        return 'Installed by you';
      case OllamaInstallation.Managed:
        return 'Installed by Orbit';
      default:
        return 'Not installed';
    }
  });

  public constructor(
    private readonly bridge: OrbitBridge,
    formBuilder: NonNullableFormBuilder,
    destroyRef: DestroyRef,
  ) {
    this.model = formBuilder.control<string>('llama3.2:3b');
    destroyRef.onDestroy(
      bridge.ai.onOllamaProgress((progress: OllamaProgress): void => {
        this.progress.set(progress.done ? undefined : progress);
        if (progress.done) {
          this.failure.set(progress.error ?? '');
          void this.refresh();
        }
      }),
    );
  }

  public ngOnInit(): void {
    void this.refresh();
  }

  protected size(model: OllamaModel): string {
    return formatBytes(model.sizeBytes);
  }

  protected async refresh(): Promise<void> {
    this.status.set(await this.bridge.ai.getOllamaStatus());
  }

  protected async install(): Promise<void> {
    this.failure.set('');
    this.status.set(await this.bridge.ai.installOllama());
  }

  protected async pull(): Promise<void> {
    const name: string = this.model.value.trim();
    if (name !== '') {
      this.failure.set('');
      this.status.set(await this.bridge.ai.pullOllamaModel({ model: name }));
    }
  }

  protected async remove(model: OllamaModel): Promise<void> {
    this.status.set(await this.bridge.ai.deleteOllamaModel({ model: model.name }));
  }

  protected connect(status: OllamaStatus): void {
    this.useAsConnection.emit(status.models.map((model: OllamaModel): string => model.name));
  }
}
